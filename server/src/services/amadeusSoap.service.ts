import axios from "axios";
import { parseStringPromise } from "xml2js";
import crypto from "crypto";

// Safely get env vars (trim whitespace that can break authentication)
const getEnv = (key: string): string => (process.env[key] ?? "").trim();

export interface PasswordDigestResult {
  passwordDigest: string;
  nonce: string;
  created: string;
}

export function generatePasswordDigest(password: string): PasswordDigestResult {
  const nonce = crypto.randomBytes(16);
  const created = new Date().toISOString();

  const passwordHash = crypto.createHash("sha1").update(password, "utf8").digest();

  const combined = Buffer.concat([
    nonce,
    Buffer.from(created, "utf8"),
    passwordHash
  ]);
  const passwordDigest = crypto.createHash("sha1").update(combined).digest("base64");
  const nonceBase64 = nonce.toString("base64");

  return {
    passwordDigest,
    nonce: nonceBase64,
    created
  };
}

export async function searchFlightsSoap(params?: {
  origin?: string;
  destination?: string;
  departureDate?: string;
  returnDate?: string;
  adults?: string | number;
  cabin?: string;
}): Promise<unknown> {
  const originCode = (params?.origin || "LHR").toUpperCase();
  const destCode = (params?.destination || "JFK").toUpperCase();
  const numAdults = Number(params?.adults) || 1;

  // Convert YYYY-MM-DD → DDMMYY for Departure
  let dateStr: string;
  if (params?.departureDate) {
    const [y, m, d] = params.departureDate.split("-");
    dateStr = d + m + y.slice(-2);
  } else {
    const depDate = new Date();
    depDate.setDate(depDate.getDate() + 30);
    dateStr =
      String(depDate.getDate()).padStart(2, "0") +
      String(depDate.getMonth() + 1).padStart(2, "0") +
      String(depDate.getFullYear()).slice(-2);
  }

  // Convert YYYY-MM-DD → DDMMYY for Return
  let returnDateStr = "";
  if (params?.returnDate) {
    const [y, m, d] = params.returnDate.split("-");
    returnDateStr = d + m + y.slice(-2);
  }

  // Map Cabin Class
  let cabinCode = "";
  if (params?.cabin) {
    const c = params.cabin.toUpperCase();
    if (c === 'BUSINESS') cabinCode = 'C';
    else if (c === 'FIRST') cabinCode = 'F';
    else if (c === 'PREMIUM_ECONOMY') cabinCode = 'W';
    else cabinCode = 'M'; // Economy
  }

  const cabinXml = cabinCode ? `
      <fareOptions>
        <pricingTickInfo>
          <pricingTicketing>
            <priceType>RP</priceType>
            <priceType>RU</priceType>
          </pricingTicketing>
        </pricingTickInfo>
      </fareOptions>
      <travelFlightInfo>
        <cabinId>
          <cabin>${cabinCode}</cabin>
        </cabinId>
      </travelFlightInfo>` : "";

  const returnItineraryXml = returnDateStr ? `
      <itinerary>
        <requestedSegmentRef>
          <segRef>2</segRef>
        </requestedSegmentRef>
        <departureLocalization>
          <departurePoint>
            <locationId>${destCode}</locationId>
          </departurePoint>
        </departureLocalization>
        <arrivalLocalization>
          <arrivalPointDetails>
            <locationId>${originCode}</locationId>
          </arrivalPointDetails>
        </arrivalLocalization>
        <timeDetails>
          <firstDateTimeDetail>
            <date>${returnDateStr}</date>
          </firstDateTimeDetail>
        </timeDetails>
      </itinerary>` : "";

  // Build traveller refs for multiple adults
  const travellerRefs = Array.from({ length: numAdults }, (_, i) =>
    `            <traveller>\n              <ref>${i + 1}</ref>\n            </traveller>`
  ).join("\n");

  const messageId = `uuid:${crypto.randomUUID()}`;
  const { passwordDigest, nonce, created } = generatePasswordDigest(getEnv("AMADEUS_SOAP_PASSWORD"));

  const version = "FMPTBQ_21_4_1A";
  const endpoint = getEnv("AMADEUS_SOAP_ENDPOINT");

  const xmlRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    <add:MessageID xmlns:add="http://www.w3.org/2005/08/addressing">${messageId}</add:MessageID>
    <add:Action xmlns:add="http://www.w3.org/2005/08/addressing">http://webservices.amadeus.com/${version}</add:Action>
    <add:To xmlns:add="http://www.w3.org/2005/08/addressing">${endpoint}</add:To>
    <link:TransactionFlowLink xmlns:link="http://wsdl.amadeus.com/2010/06/ws/Link_v1"/>
    <ses:Session xmlns:ses="http://xml.amadeus.com/2010/06/Session_v3" TransactionStatusCode="Start"/>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
      <wsse:UsernameToken wsu:Id="UsernameToken-1">
        <wsse:Username>${getEnv("AMADEUS_SOAP_USERNAME")}</wsse:Username>
        <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonce}</wsse:Nonce>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
        <wsu:Created>${created}</wsu:Created>
      </wsse:UsernameToken>
    </wsse:Security>
    <AMA_SecurityHostedUser xmlns="http://xml.amadeus.com/2010/06/Security_v1">
      <UserID AgentDutyCode="SU" RequestorType="U" PseudoCityCode="${getEnv("AMADEUS_OFFICE_ID")}" POS_Type="1"/>
    </AMA_SecurityHostedUser>
  </soapenv:Header>
  <soapenv:Body>
    <Fare_MasterPricerTravelBoardSearch xmlns="http://xml.amadeus.com/${version}">
      <numberOfUnit>
        <unitNumberDetail>
          <numberOfUnits>${numAdults}</numberOfUnits>
          <typeOfUnit>PX</typeOfUnit>
        </unitNumberDetail>
        <unitNumberDetail>
          <numberOfUnits>50</numberOfUnits>
          <typeOfUnit>RC</typeOfUnit>
        </unitNumberDetail>
      </numberOfUnit>
      <paxReference>
        <ptc>ADT</ptc>
${travellerRefs}
      </paxReference>${cabinXml}
      <itinerary>
        <requestedSegmentRef>
          <segRef>1</segRef>
        </requestedSegmentRef>
        <departureLocalization>
          <departurePoint>
            <locationId>${originCode}</locationId>
          </departurePoint>
        </departureLocalization>
        <arrivalLocalization>
          <arrivalPointDetails>
            <locationId>${destCode}</locationId>
          </arrivalPointDetails>
        </arrivalLocalization>
        <timeDetails>
          <firstDateTimeDetail>
            <date>${dateStr}</date>
          </firstDateTimeDetail>
        </timeDetails>
      </itinerary>${returnItineraryXml}
    </Fare_MasterPricerTravelBoardSearch>
  </soapenv:Body>
</soapenv:Envelope>`;

  try {
    const response = await axios.post(endpoint, xmlRequest, {
      headers: {
        "Content-Type": "text/xml; charset=UTF-8",
        SOAPAction: `http://webservices.amadeus.com/${version}`
      },
      timeout: 30000,
      validateStatus: () => true
    });

    if (response.status >= 400 || (typeof response.data === 'string' && response.data.includes('<soap:Fault>'))) {
      const match = typeof response.data === 'string' ? response.data.match(/<faultstring>(.*?)<\/faultstring>/s) : null;
      console.warn(`[Amadeus SOAP] Provider fault: ${match ? match[1].trim() : `Status ${response.status}`}`);
      return null;
    }

    const parsed = await parseStringPromise(response.data, {
      explicitArray: false
    });

    return parsed;
  } catch (err: any) {
    console.warn(`[Amadeus SOAP] Request failed: ${err?.message || err}`);
    return null;
  }
}

// ═══════════════════════════════════════════════════════════
// HOTEL SEARCH (Hotel_MultiSingleAvailability)
// ═══════════════════════════════════════════════════════════
export async function searchHotelsSoap(params?: {
  cityCode?: string;
  checkInDate?: string;   // YYYY-MM-DD
  checkOutDate?: string;  // YYYY-MM-DD
  adults?: string | number;
}): Promise<unknown> {
  const city = (params?.cityCode || "LON").toUpperCase();
  const numAdults = Number(params?.adults) || 1;

  // Format dates: YYYY-MM-DD → DDMMYY
  function fmtDate(d?: string, daysFromNow = 30): string {
    let dt: Date;
    if (d) {
      dt = new Date(d);
    } else {
      dt = new Date();
      dt.setDate(dt.getDate() + daysFromNow);
    }
    return String(dt.getDate()).padStart(2, "0") +
      String(dt.getMonth() + 1).padStart(2, "0") +
      String(dt.getFullYear()).slice(-2);
  }

  const checkInStr = fmtDate(params?.checkInDate, 30);
  const checkOutStr = fmtDate(params?.checkOutDate, 34);

  const messageId = `uuid:${crypto.randomUUID()}`;
  const { passwordDigest, nonce, created } = generatePasswordDigest(getEnv("AMADEUS_SOAP_PASSWORD"));

  const version = "HBSSAR_17_1_1A";
  const endpoint = getEnv("AMADEUS_SOAP_ENDPOINT");

  const xmlRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    <add:MessageID xmlns:add="http://www.w3.org/2005/08/addressing">${messageId}</add:MessageID>
    <add:Action xmlns:add="http://www.w3.org/2005/08/addressing">http://webservices.amadeus.com/${version}</add:Action>
    <add:To xmlns:add="http://www.w3.org/2005/08/addressing">${endpoint}</add:To>
    <link:TransactionFlowLink xmlns:link="http://wsdl.amadeus.com/2010/06/ws/Link_v1"/>
    <ses:Session xmlns:ses="http://xml.amadeus.com/2010/06/Session_v3" TransactionStatusCode="Start"/>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
      <wsse:UsernameToken wsu:Id="UsernameToken-1">
        <wsse:Username>${getEnv("AMADEUS_SOAP_USERNAME")}</wsse:Username>
        <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonce}</wsse:Nonce>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
        <wsu:Created>${created}</wsu:Created>
      </wsse:UsernameToken>
    </wsse:Security>
    <AMA_SecurityHostedUser xmlns="http://xml.amadeus.com/2010/06/Security_v1">
      <UserID AgentDutyCode="SU" RequestorType="U" PseudoCityCode="${getEnv("AMADEUS_OFFICE_ID")}" POS_Type="1"/>
    </AMA_SecurityHostedUser>
  </soapenv:Header>
  <soapenv:Body>
    <Hotel_MultiSingleAvailability xmlns="http://xml.amadeus.com/${version}">
      <availRequestSegments>
        <availRequestSegment>
          <hotelSearchCriteria>
            <criterion>
              <hotelRef>
                <chainCode/>
                <cityCode>${city}</cityCode>
              </hotelRef>
              <stayDateRange>
                <startDate>${checkInStr}</startDate>
                <endDate>${checkOutStr}</endDate>
              </stayDateRange>
              <roomStayCandidates>
                <roomStayCandidate>
                  <guestCountList>
                    <guestCount AgeQualifyingCode="10" Count="${numAdults}"/>
                  </guestCountList>
                </roomStayCandidate>
              </roomStayCandidates>
            </criterion>
          </hotelSearchCriteria>
        </availRequestSegment>
      </availRequestSegments>
    </Hotel_MultiSingleAvailability>
  </soapenv:Body>
</soapenv:Envelope>`;

  console.log("[SOAP Hotel] Sending request to:", endpoint);

  const response = await axios.post(endpoint, xmlRequest, {
    headers: {
      "Content-Type": "text/xml; charset=UTF-8",
      SOAPAction: `http://webservices.amadeus.com/${version}`
    },
    timeout: 30000,
    validateStatus: () => true  // Don't throw on 500 — let us inspect the response
  });

  console.log("[SOAP Hotel] Status:", response.status);
  if (response.status >= 400) {
    console.error("[SOAP Hotel] Error response:", response.data?.substring?.(0, 500) || response.data);
  }

  const parsed = await parseStringPromise(response.data, {
    explicitArray: false
  });

  // Check for SOAP fault
  const fault = parsed?.['soapenv:Envelope']?.['soapenv:Body']?.['soapenv:Fault'];
  if (fault) {
    const faultString = fault?.faultstring || fault?.faultcode || 'Unknown SOAP fault';
    console.error("[SOAP Hotel] SOAP Fault:", JSON.stringify(fault, null, 2));
    throw new Error(`Amadeus SOAP Fault: ${faultString}`);
  }

  return parsed;
}

export async function testCrypticCommand(): Promise<unknown> {
  const messageId = `uuid:${crypto.randomUUID()}`;
  const { passwordDigest, nonce, created } = generatePasswordDigest(getEnv("AMADEUS_SOAP_PASSWORD"));

  const version = "HSFCCQ_07_3_1A";
  const endpoint = getEnv("AMADEUS_SOAP_ENDPOINT");

  const xmlRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    <add:MessageID xmlns:add="http://www.w3.org/2005/08/addressing">${messageId}</add:MessageID>
    <add:Action xmlns:add="http://www.w3.org/2005/08/addressing">http://webservices.amadeus.com/${version}</add:Action>
    <add:To xmlns:add="http://www.w3.org/2005/08/addressing">${endpoint}</add:To>
    <link:TransactionFlowLink xmlns:link="http://wsdl.amadeus.com/2010/06/ws/Link_v1"/>
    <ses:Session xmlns:ses="http://xml.amadeus.com/2010/06/Session_v3" TransactionStatusCode="Start"/>
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
      <wsse:UsernameToken wsu:Id="UsernameToken-1">
        <wsse:Username>${getEnv("AMADEUS_SOAP_USERNAME")}</wsse:Username>
        <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonce}</wsse:Nonce>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
        <wsu:Created>${created}</wsu:Created>
      </wsse:UsernameToken>
    </wsse:Security>
    <AMA_SecurityHostedUser xmlns="http://xml.amadeus.com/2010/06/Security_v1">
      <UserID AgentDutyCode="SU" RequestorType="U" PseudoCityCode="${getEnv("AMADEUS_OFFICE_ID")}" POS_Type="1"/>
    </AMA_SecurityHostedUser>
  </soapenv:Header>
  <soapenv:Body>
    <Command_Cryptic xmlns="http://xml.amadeus.com/${version}">
      <messageAction>
        <messageFunctionDetails>
          <messageFunction>M</messageFunction>
        </messageFunctionDetails>
      </messageAction>
      <longTextString>
        <textStringDetails>AN01MAY LHRJFK</textStringDetails>
      </longTextString>
    </Command_Cryptic>
  </soapenv:Body>
</soapenv:Envelope>`;

  console.log("TESTING CRYPTIC COMMAND:");
  console.log(xmlRequest);

  const response = await axios.post(endpoint, xmlRequest, {
    headers: {
      "Content-Type": "text/xml; charset=UTF-8",
      SOAPAction: `http://webservices.amadeus.com/${version}`
    },
    timeout: 30000
  });

  console.log("\nCRYPTIC RESPONSE:");
  console.log(response.data);

  const parsed = await parseStringPromise(response.data, {
    explicitArray: false
  });

  return parsed;
}

// ═══════════════════════════════════════════════════════════
// STATEFUL SESSION MANAGER (For PNR & E-Ticket Retrieval)
// ═══════════════════════════════════════════════════════════
export class AmadeusSession {
  private sessionId: string | null = null;
  private sequenceNumber: string | null = null;
  private securityToken: string | null = null;

  private extractSessionHeaders(parsed: any) {
    const header = parsed?.['soapenv:Envelope']?.['soapenv:Header'];
    if (!header) return;

    // Locate the Session node (might use awsse: or ses: prefix)
    const sessionNode = header['awsse:Session'] || header['ses:Session'] || header['Session'];
    if (sessionNode) {
      this.sessionId = sessionNode['awsse:SessionId'] || sessionNode['ses:SessionId'] || sessionNode['SessionId'] || this.sessionId;
      this.sequenceNumber = sessionNode['awsse:SequenceNumber'] || sessionNode['ses:SequenceNumber'] || sessionNode['SequenceNumber'] || this.sequenceNumber;
      this.securityToken = sessionNode['awsse:SecurityToken'] || sessionNode['ses:SecurityToken'] || sessionNode['SecurityToken'] || this.securityToken;
    }
  }

  private async sendRequest(action: string, version: string, bodyXml: string, isStart = false, isEnd = false) {
    const messageId = `uuid:${crypto.randomUUID()}`;
    const { passwordDigest, nonce, created } = generatePasswordDigest(getEnv("AMADEUS_SOAP_PASSWORD"));
    const endpoint = getEnv("AMADEUS_SOAP_ENDPOINT");

    let transactionStatusCode = "In";
    if (isStart) transactionStatusCode = "Start";
    if (isEnd) transactionStatusCode = "End";

    // Inject session routing info if we already have it
    let sessionHeader = `<ses:Session xmlns:ses="http://xml.amadeus.com/2010/06/Session_v3" TransactionStatusCode="${transactionStatusCode}"/>`;
    if (this.sessionId && this.sequenceNumber) {
        // Amadeus expects SequenceNumber to be incremented, but often the SDK or Amadeus does this if we just reflect it back
        // Or we might need to manually increment it. But passing the one we got in the last response is standard.
        sessionHeader = `
    <ses:Session xmlns:ses="http://xml.amadeus.com/2010/06/Session_v3" TransactionStatusCode="${transactionStatusCode}">
      <ses:SessionId>${this.sessionId}</ses:SessionId>
      <ses:SequenceNumber>${this.sequenceNumber}</ses:SequenceNumber>
      <ses:SecurityToken>${this.securityToken}</ses:SecurityToken>
    </ses:Session>`;
    }

    // Security header is only needed on the first (Start) request
    const securityHeader = isStart ? `
    <wsse:Security xmlns:wsse="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-secext-1.0.xsd" xmlns:wsu="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-wssecurity-utility-1.0.xsd">
      <wsse:UsernameToken wsu:Id="UsernameToken-1">
        <wsse:Username>${getEnv("AMADEUS_SOAP_USERNAME")}</wsse:Username>
        <wsse:Nonce EncodingType="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-soap-message-security-1.0#Base64Binary">${nonce}</wsse:Nonce>
        <wsse:Password Type="http://docs.oasis-open.org/wss/2004/01/oasis-200401-wss-username-token-profile-1.0#PasswordDigest">${passwordDigest}</wsse:Password>
        <wsu:Created>${created}</wsu:Created>
      </wsse:UsernameToken>
    </wsse:Security>
    <AMA_SecurityHostedUser xmlns="http://xml.amadeus.com/2010/06/Security_v1">
      <UserID AgentDutyCode="SU" RequestorType="U" PseudoCityCode="${getEnv("AMADEUS_OFFICE_ID")}" POS_Type="1"/>
    </AMA_SecurityHostedUser>` : "";

    const xmlRequest = `<?xml version="1.0" encoding="UTF-8"?>
<soapenv:Envelope xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/">
  <soapenv:Header>
    <add:MessageID xmlns:add="http://www.w3.org/2005/08/addressing">${messageId}</add:MessageID>
    <add:Action xmlns:add="http://www.w3.org/2005/08/addressing">http://webservices.amadeus.com/${version}</add:Action>
    <add:To xmlns:add="http://www.w3.org/2005/08/addressing">${endpoint}</add:To>
    <link:TransactionFlowLink xmlns:link="http://wsdl.amadeus.com/2010/06/ws/Link_v1"/>
    ${sessionHeader}${securityHeader}
  </soapenv:Header>
  <soapenv:Body>
    ${bodyXml}
  </soapenv:Body>
</soapenv:Envelope>`;

    console.log(`[AmadeusSession] Sending ${action} to: ${endpoint}`);

    const response = await axios.post(endpoint, xmlRequest, {
      headers: {
        "Content-Type": "text/xml; charset=UTF-8",
        SOAPAction: `http://webservices.amadeus.com/${version}`
      },
      timeout: 30000,
      validateStatus: () => true
    });

    if (response.status >= 400) {
      console.error(`[AmadeusSession] HTTP ${response.status} Error (FULL):`, response.data);
    }

    const parsed = await parseStringPromise(response.data, {
      explicitArray: false
    });

    const envelope = parsed?.['soapenv:Envelope'] || parsed?.['soap:Envelope'] || parsed?.Envelope;
    const body = envelope?.['soapenv:Body'] || envelope?.['soap:Body'] || envelope?.Body;
    const fault = body?.['soapenv:Fault'] || body?.['soap:Fault'] || body?.Fault;
    
    if (fault) {
      const faultString = fault?.faultstring || fault?.faultcode || 'Unknown SOAP fault';
      console.error(`[AmadeusSession] SOAP Fault:`, JSON.stringify(fault, null, 2));
      throw new Error(`Amadeus SOAP Fault: ${faultString}`);
    }

    if (response.status >= 400) {
        throw new Error(`Amadeus HTTP Error ${response.status}`);
    }

    this.extractSessionHeaders(parsed);

    return parsed;
  }

  public async retrievePnr(pnr: string) {
    const version = "PNRRET_17_1_1A"; 
    const bodyXml = `
    <PNR_Retrieve xmlns="http://xml.amadeus.com/${version}">
      <retrievalFacts>
        <retrieve>
          <type>2</type>
        </retrieve>
        <reservationOrProfileIdentifier>
          <reservation>
            <controlNumber>${pnr}</controlNumber>
          </reservation>
        </reservationOrProfileIdentifier>
      </retrievalFacts>
    </PNR_Retrieve>`;
    
    return await this.sendRequest('PNR_Retrieve', version, bodyXml, true, false);
  }

  public async createPnr(bookingData: any): Promise<string> {
    const flight = bookingData.flight;
    const pax = bookingData.passenger || [];
    const contact = bookingData.contact || {};
    
    // 1. Air_SellFromRecommendation
    const numPax = pax.length || 1;
    let itineraryDetailsXml = '';
    
    let segmentXml = '';
    const segments = flight.segments || [];
    for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        // Convert ISO date 2024-12-10T08:00:00 to DDMMYY (e.g. 101224)
        const d = new Date(seg.departureTime);
        const ddMMyy = String(d.getDate()).padStart(2, '0') + String(d.getMonth() + 1).padStart(2, '0') + String(d.getFullYear()).slice(-2);
        
        segmentXml += `
        <segmentInformation>
          <flightDate>
            <departureDate>${ddMMyy}</departureDate>
          </flightDate>
          <boardPointDetails><trueLocationId>${seg.origin}</trueLocationId></boardPointDetails>
          <offpointDetails><trueLocationId>${seg.destination}</trueLocationId></offpointDetails>
          <companyDetails><marketingCompany>${seg.carrier}</marketingCompany></companyDetails>
          <flightIdentification><flightNumber>${seg.flightNumber}</flightNumber></flightIdentification>
          <actionDetails><quantity>${numPax}</quantity><statusCode>NN</statusCode></actionDetails>
        </segmentInformation>`;
    }
    
    const sellVersion = "ITAAREQ_05_2_1A";
    const sellXml = `
    <Air_SellFromRecommendation xmlns="http://xml.amadeus.com/${sellVersion}">
      <messageActionDetails>
        <messageFunctionDetails>
          <messageFunction>183</messageFunction>
          <additionalMessageFunction>M1</additionalMessageFunction>
        </messageFunctionDetails>
      </messageActionDetails>
      <itineraryDetails>
        <originDestinationDetails>
          <origin>${flight.origin}</origin>
          <destination>${flight.destination}</destination>
        </originDestinationDetails>
        ${segmentXml}
      </itineraryDetails>
    </Air_SellFromRecommendation>`;
    
    console.log('[Amadeus] 🚀 Executing Air_SellFromRecommendation...');
    await this.sendRequest('Air_SellFromRecommendation', sellVersion, sellXml, true, false);

    // 2. PNR_AddMultiElements
    let paxElements = '';
    for (let i = 0; i < pax.length; i++) {
        const p = pax[i];
        paxElements += `
        <travellerInfo>
            <elementManagementPassenger>
                <reference>
                    <qualifier>PR</qualifier>
                    <number>${i + 1}</number>
                </reference>
                <segmentName>NM</segmentName>
            </elementManagementPassenger>
            <passengerData>
                <travellerInformation>
                    <traveller>
                        <surname>${(p.lastName || 'DOE').toUpperCase()}</surname>
                        <quantity>1</quantity>
                    </traveller>
                    <passenger>
                        <firstName>${(p.firstName || 'JOHN').toUpperCase()}</firstName>
                        <type>ADT</type>
                    </passenger>
                </travellerInformation>
            </passengerData>
        </travellerInfo>`;
    }

    const addVersion = "PNRADD_21_1_1A";
    const addXml = `
    <PNR_AddMultiElements xmlns="http://xml.amadeus.com/${addVersion}">
        <pnrActions>
            <optionCode>11</optionCode>
        </pnrActions>
        ${paxElements}
        <dataElementsMaster>
            <marker1/>
            <dataElementsIndiv>
                <elementManagementData>
                    <segmentName>AP</segmentName>
                </elementManagementData>
                <freetextData>
                    <freetextDetail>
                        <subjectQualifier>3</subjectQualifier>
                        <type>P02</type>
                    </freetextDetail>
                    <longFreetext>${contact.phone || '0000000000'}</longFreetext>
                </freetextData>
            </dataElementsIndiv>
            <dataElementsIndiv>
                <elementManagementData>
                    <segmentName>AP</segmentName>
                </elementManagementData>
                <freetextData>
                    <freetextDetail>
                        <subjectQualifier>3</subjectQualifier>
                        <type>P02</type>
                    </freetextDetail>
                    <longFreetext>${contact.email || 'test@example.com'}</longFreetext>
                </freetextData>
            </dataElementsIndiv>
            <dataElementsIndiv>
                <elementManagementData>
                    <segmentName>TK</segmentName>
                </elementManagementData>
                <ticketElement>
                    <passengerType>T</passengerType>
                    <ticket>
                        <indicator>OK</indicator>
                    </ticket>
                </ticketElement>
            </dataElementsIndiv>
        </dataElementsMaster>
    </PNR_AddMultiElements>`;

    console.log('[Amadeus] 🚀 Executing PNR_AddMultiElements to commit PNR...');
    const addResponse: any = await this.sendRequest('PNR_AddMultiElements', addVersion, addXml, false, true);

    const pnrHeader = addResponse?.['soapenv:Envelope']?.['soapenv:Body']?.['PNR_Reply']?.['pnrHeader'];
    const pnr = pnrHeader?.reservationInfo?.reservation?.controlNumber;

    if (!pnr) {
        console.error('[Amadeus] Failed to extract PNR from PNR_Reply. Raw Body:', JSON.stringify(addResponse?.['soapenv:Envelope']?.['soapenv:Body']));
        throw new Error('PNR creation failed: No control number returned.');
    }

    console.log(`[Amadeus] ✅ Successfully created PNR: ${pnr}`);
    return pnr;
  }

  public async retrieveETicket(ticketNumber?: string) {
    const version = "TKTREQ_16_1_1A";
    const numberXml = ticketNumber 
      ? `<documentDetails><number>${ticketNumber}</number></documentDetails>` 
      : "";

    const bodyXml = `
    <eTicket_RecordRetrieve xmlns="http://xml.amadeus.com/${version}">
      <ticketRecordDetails>
        ${numberXml}
      </ticketRecordDetails>
    </eTicket_RecordRetrieve>`;

    return await this.sendRequest('eTicket_RecordRetrieve', version, bodyXml, false, false);
  }

  public async closeSession() {
    if (!this.sessionId) return;
    const version = "VLSSOQ_04_1_1A";
    const bodyXml = `<Security_SignOut xmlns="http://xml.amadeus.com/${version}" />`;
    return await this.sendRequest('Security_SignOut', version, bodyXml, false, true);
  }
}

