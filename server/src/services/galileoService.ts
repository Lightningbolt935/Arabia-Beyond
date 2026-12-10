import axios from 'axios';
import { parseStringPromise } from 'xml2js';

export interface GalileoSearchRequest {
  origin: string;
  destination: string;
  departureDate: string;
  passengers: number;
  cabin?: string;
}

const GALILEO_CABIN_MAP: Record<string, string> = {
  BUSINESS: 'Business',
  FIRST: 'First',
  PREMIUM_ECONOMY: 'PremiumEconomy',
};

export const fetchGalileoFlights = async (params: GalileoSearchRequest): Promise<any> => {
  const origin = (params.origin || '').trim().toUpperCase();
  const destination = (params.destination || '').trim().toUpperCase();
  const departureDate = (params.departureDate || '').trim();
  const paxCount = Math.max(1, Math.min(9, Number(params.passengers) || 1));
  const cabinType = GALILEO_CABIN_MAP[(params.cabin || '').trim().toUpperCase()];

  const USERNAME = process.env.TRAVELPORT_USERNAME as string;
  const PASSWORD = process.env.TRAVELPORT_PASSWORD as string;
  const URI = process.env.TRAVELPORT_ENDPOINT as string;
  const TARGET_BRANCH = process.env.TRAVELPORT_TARGET_BRANCH as string;

  const auth = Buffer.from(`${USERNAME}:${PASSWORD}`).toString('base64');
  const paxXml = Array.from({ length: paxCount }, () => '<com:SearchPassenger Code="ADT"/>').join('\n             ');
  const legModifiersXml = cabinType
    ? `<air:AirLegModifiers><air:PermittedCabins><com:CabinClass Type="${cabinType}"/></air:PermittedCabins></air:AirLegModifiers>`
    : '';

  const soapPayload = `
    <soapenv:Envelope 
      xmlns:soapenv="http://schemas.xmlsoap.org/soap/envelope/" 
      xmlns:air="http://www.travelport.com/schema/air_v52_0" 
      xmlns:com="http://www.travelport.com/schema/common_v52_0">
       <soapenv:Header/>
       <soapenv:Body>
          <air:LowFareSearchReq 
            TraceId="ArabiaBeyond_AI_Search" 
            AuthorizedBy="user" 
            TargetBranch="${TARGET_BRANCH}">
             <com:BillingPointOfSaleInfo OriginApplication="UAPI"/>
             <air:SearchAirLeg>
                <air:SearchOrigin>
                   <com:CityOrAirport Code="${origin}"/>
                </air:SearchOrigin>
                <air:SearchDestination>
                   <com:CityOrAirport Code="${destination}"/>
                </air:SearchDestination>
                <air:SearchDepTime PreferredTime="${departureDate}"/>
                ${legModifiersXml}
             </air:SearchAirLeg>
             <air:AirSearchModifiers MaxSolutions="250">
                <air:PreferredProviders>
                   <com:Provider Code="1G"/>
                </air:PreferredProviders>
             </air:AirSearchModifiers>
             ${paxXml}
          </air:LowFareSearchReq>
       </soapenv:Body>
    </soapenv:Envelope>
  `;

  try {
    const response = await axios.post(URI, soapPayload, {
      headers: {
        'Content-Type': 'text/xml;charset=UTF-8',
        'Authorization': `Basic ${auth}`,
        'SOAPAction': 'AirService'
      },
      timeout: 30000,
      validateStatus: () => true
    });

    const jsonResponse = await parseStringPromise(response.data, {
      explicitArray: false,
      ignoreAttrs: false,
      mergeAttrs: true
    });

    const body = jsonResponse?.['SOAP:Envelope']?.['SOAP:Body'];
    if (!body || body['SOAP:Fault']) {
      const faultMsg = body?.['SOAP:Fault']?.faultstring || `Travelport status ${response.status}`;
      console.warn('[Galileo API] Response fault:', faultMsg);
      return null;
    }

    return body['air:LowFareSearchRsp'] || null;
  } catch (err: any) {
    console.error('[Galileo API] Request error:', err?.message || err);
    return null;
  }
};