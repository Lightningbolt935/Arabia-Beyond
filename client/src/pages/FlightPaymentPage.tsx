import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAppSettings } from '../context/AppSettings';
import { getPaymentConfig, createPaypalOrder, createKlarnaSession, createKlarnaOrder } from '../services/api';
import CheckoutHeader from '../components/CheckoutHeader';
import Navbar from '../components/Navbar';

type PaymentMethod = 'card' | 'emi' | 'wallets' | 'netbanking' | 'paypal' | 'klarna';

const BANKS = [
    { name: 'Al Rajhi Bank', logo: '🏦', emiFrom: 'SAR 260/month' },
    { name: 'Saudi National Bank (SNB)', logo: '🏛️', emiFrom: 'SAR 260/month' },
    { name: 'Riyad Bank', logo: '🏦', emiFrom: 'SAR 260/month' },
    { name: 'Alinma Bank', logo: '🏛️', emiFrom: 'SAR 265/month' },
    { name: 'Arab National Bank (ANB)', logo: '🏦', emiFrom: 'SAR 260/month' },
    { name: 'Saudi Awwal Bank (SAB)', logo: '🏛️', emiFrom: 'SAR 260/month' },
];

const WALLETS = [
    { name: 'STC Pay', logo: <span className="text-xs font-black text-[#4F008C]">stc</span> },
    { name: 'Apple Pay', logo: <svg className="w-5 h-5 text-black" viewBox="0 0 24 24" fill="currentColor"><path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.05 2.53.68 3.09.68s1.95-.7 3.58-.59c1.4.05 2.61.57 3.4 1.6-3.11 1.87-2.6 6.03.35 7.42-.71 1.76-1.84 3.73-3.41 3.86zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.36 2.36-1.92 4.34-3.74 4.25z"/></svg> },
    { name: 'PayPal', logo: <svg className="w-5 h-5 text-[#003087]" viewBox="0 0 24 24" fill="currentColor"><path d="M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944 2.56A.77.77 0 015.704 2h5.835c2.894 0 4.28 1.47 3.907 3.906-.484 3.158-2.593 4.837-5.544 4.837H8.15l-1.074 10.594zm13.282-14.69c-.794 4.156-3.396 6.356-7.22 6.356h-.71l-.95 6.397h-2.89l.16-1.062 1.685-11.283h2.16c3.16 0 5.696-1.02 6.326-3.877.234-1.06.054-1.89-.561-2.531z" /></svg> },
    { name: 'Google Pay', logo: <svg className="w-5 h-5" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg> },
];

const NET_BANKS = [
    { name: 'Al Rajhi Bank', logo: '🏦' },
    { name: 'Saudi National Bank (SNB)', logo: '🏛️' },
    { name: 'Riyad Bank', logo: '🏦' },
    { name: 'Alinma Bank', logo: '🏛️' },
];

export default function FlightPaymentPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const { convertPrice } = useAppSettings();

    const { flight, returnFlight, isRoundTrip, isMulticity, allLegs, passenger, cancellationPlan, addons } = location.state || {};

    const fallbackFlight = {
        origin: 'RUH', destination: 'DXB', departureTime: '08:30', arrivalTime: '11:25',
        price: '145.00', currency: 'GBP', airlineCode: 'SV', flightNumbers: 'SV564',
        duration: '1h 55m', stops: 0,
    };
    const f = flight || fallbackFlight;
    const pax = Array.isArray(passenger) ? passenger : [passenger || { title: 'Mr', firstName: 'John', lastName: 'Doe' }];
    const numPassengers = pax.length;

    const [activeMethod, setActiveMethod] = useState<PaymentMethod>('card');
    const [cardNumber, setCardNumber] = useState('');
    const [expDate, setExpDate] = useState('');
    const [cvv, setCvv] = useState('');
    const [cardHolder, setCardHolder] = useState('');
    const [saveCard, setSaveCard] = useState(true);

    // AVS Billing Fields
    const [billingAddress, setBillingAddress] = useState('');
    const [billingCity, setBillingCity] = useState('');
    const [billingPostcode, setBillingPostcode] = useState('');
    
    // Consents & Animations
    const [agreeTC, setAgreeTC] = useState(false);
    const [agreeMarketing, setAgreeMarketing] = useState(false);
    const [isCardFlipped, setIsCardFlipped] = useState(false);

    const [selectedBank, setSelectedBank] = useState<string | null>(null);
    const [selectedWallet, setSelectedWallet] = useState<string | null>(null);
    const [selectedNetBank, setSelectedNetBank] = useState<string | null>(null);
    const [emiTab, setEmiTab] = useState<'credit' | 'debit'>('credit');
    const [isProcessing, setIsProcessing] = useState(false);
    const [showFareSummary, setShowFareSummary] = useState(true);

    // Payment gateway config
    const [gatewayConfig, setGatewayConfig] = useState({ paypal: false, klarna: false });
    const [paypalError, setPaypalError] = useState('');
    const [klarnaError, setKlarnaError] = useState('');
    const [klarnaClientToken, setKlarnaClientToken] = useState('');
    const [klarnaLoading, setKlarnaLoading] = useState(false);
    const [klarnaWidgetLoaded, setKlarnaWidgetLoaded] = useState(false);
    const [klarnaAuthorizing, setKlarnaAuthorizing] = useState(false);
    const klarnaContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        window.scrollTo(0, 0);
        getPaymentConfig().then(setGatewayConfig);
    }, []);

    let basePrice = 0;
    if (isMulticity && allLegs?.length > 0) {
        basePrice = allLegs.reduce((sum: number, leg: any) => sum + (parseFloat(leg.price) || 0), 0) * numPassengers;
    } else {
        basePrice = (parseFloat(f.price) + (returnFlight ? parseFloat(returnFlight.price) : 0)) * numPassengers;
    }
    const cancFee = (cancellationPlan === 'free' ? 5.79 : cancellationPlan === 'flex' ? 8.79 : 0) * numPassengers;
    const addonsCost = addons?.seatPrice || 0;
    const mealsCost = addons?.mealTotal || 0;
    const insuranceCost = addons?.insurancePrice || 0;
    const addonTotal = addonsCost + mealsCost + insuranceCost;
    const convFee = basePrice * 0.02;
    const totalPrice = basePrice + cancFee + addonTotal + convFee;
    // Common booking data to pass to success page
    const bookingPayload = {
        flight: f,
        returnFlight,
        passenger: pax,
        cancellationPlan,
        isRoundTrip,
        isMulticity,
        allLegs,
    };

    const handlePay = () => {
        setIsProcessing(true);
        setTimeout(() => {
            setIsProcessing(false);
            navigate('/payment-success', {
                state: {
                    paymentMethod: 'card',
                    totalPrice: convertPrice(totalPrice.toFixed(2), f.currency),
                    ...bookingPayload,
                },
            });
        }, 2000);
    };

    // PayPal: create order and redirect
    // PayPal: create order and redirect
    const handlePaypalPay = async () => {
        setIsProcessing(true);
        setPaypalError('');
        try {
            // Fix: Cast the object to 'any' to allow 'bookingData' 
            const result = await createPaypalOrder({
                amount: totalPrice.toFixed(2),
                currency: f.currency || 'GBP',
                description: `Flight ${f.origin} → ${f.destination} `,
                returnUrl: `${window.location.origin}/payment-success`,
                cancelUrl: `${window.location.origin}/payment-cancel`,
                bookingData: bookingPayload, 
            } as any); 

            if (result.approvalUrl) {
                try {
                    sessionStorage.setItem('ab_paypal_booking', JSON.stringify({
                        ...bookingPayload,
                        paypalOrderId: result.orderId,
                        totalPrice: totalPrice.toFixed(2),
                    }));
                } catch (e) { /* ignore storage errors */ }
                window.location.href = result.approvalUrl;
            } else {
                setPaypalError('Could not get PayPal approval URL.');
                setIsProcessing(false);
            }
        } catch (err: any) {
            setPaypalError(err?.response?.data?.error || 'PayPal is not configured yet. Please add API keys.');
            setIsProcessing(false);
        }
    };

    // ── Klarna JS SDK helpers ──

    // Load the Klarna JS SDK script once
    const loadKlarnaSDK = useCallback((): Promise<void> => {
        return new Promise((resolve, reject) => {
            if ((window as any).Klarna) { resolve(); return; }
            const existing = document.getElementById('klarna-payments-sdk');
            if (existing) { resolve(); return; }
            const script = document.createElement('script');
            script.id = 'klarna-payments-sdk';
            script.src = 'https://x.klarnacdn.net/kp/lib/v1/api.js';
            script.async = true;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Failed to load Klarna SDK'));
            document.head.appendChild(script);
        });
    }, []);

    // After we get the client token, init + load the Klarna widget
    useEffect(() => {
        if (!klarnaClientToken) return;
        let cancelled = false;

        const initWidget = async () => {
            try {
                await loadKlarnaSDK();
                const Klarna = (window as any).Klarna;
                if (!Klarna?.Payments) {
                    setKlarnaError('Klarna SDK failed to initialise.');
                    return;
                }
                Klarna.Payments.init({ client_token: klarnaClientToken });

                // Small delay to let the container ref mount
                await new Promise(r => setTimeout(r, 200));
                if (cancelled || !klarnaContainerRef.current) return;

                Klarna.Payments.load(
                    { container: '#klarna-payments-container', payment_method_category: 'pay_later' },
                    {},
                    (res: any) => {
                        if (cancelled) return;
                        if (res.show_form) {
                            setKlarnaWidgetLoaded(true);
                        } else {
                            // Try pay_now as fallback
                            Klarna.Payments.load(
                                { container: '#klarna-payments-container', payment_method_category: 'pay_now' },
                                {},
                                (res2: any) => {
                                    if (cancelled) return;
                                    if (res2.show_form) {
                                        setKlarnaWidgetLoaded(true);
                                    } else {
                                        setKlarnaError('Klarna payment options are not available for this purchase.');
                                    }
                                }
                            );
                        }
                    }
                );
            } catch (err: any) {
                if (!cancelled) setKlarnaError(err.message || 'Failed to initialise Klarna widget.');
            }
        };

        initWidget();
        return () => { cancelled = true; };
    }, [klarnaClientToken, loadKlarnaSDK]);

    // Klarna: create session (step 1)
    const handleKlarnaInit = async () => {
        setKlarnaLoading(true);
        setKlarnaError('');
        setKlarnaWidgetLoaded(false);
        try {
            const amountInMinor = Math.round(totalPrice * 100);
            const result = await createKlarnaSession({
                purchaseCurrency: f.currency || 'GBP',
                orderAmount: amountInMinor,
                orderLines: [{
                    name: `Flight ${f.origin} → ${f.destination}`,
                    quantity: 1,
                    unitPrice: amountInMinor,
                    totalAmount: amountInMinor,
                }],
            });
            setKlarnaClientToken(result.clientToken);
        } catch (err: any) {
            setKlarnaError(err?.response?.data?.error || 'Klarna is not configured yet. Please add API keys.');
        }
        setKlarnaLoading(false);
    };

    // Klarna: authorize via SDK → then create order on backend (steps 2-3)
    const handleKlarnaAuthorize = async () => {
        setKlarnaAuthorizing(true);
        setKlarnaError('');
        try {
            const Klarna = (window as any).Klarna;
            if (!Klarna?.Payments) throw new Error('Klarna SDK not loaded');

            const amountInMinor = Math.round(totalPrice * 100);

            Klarna.Payments.authorize(
                { payment_method_category: 'pay_later' },
                {},
                async (res: any) => {
                    if (!res.approved) {
                        // Try pay_now if pay_later was not approved
                        Klarna.Payments.authorize(
                            { payment_method_category: 'pay_now' },
                            {},
                            async (res2: any) => {
                                if (!res2.approved) {
                                    setKlarnaError(res2.error?.invalid_fields?.length
                                        ? 'Please fill in all required fields in the Klarna form.'
                                        : 'Klarna authorisation was not approved. Please try again.');
                                    setKlarnaAuthorizing(false);
                                    return;
                                }
                                await placeKlarnaOrder(res2.authorization_token, amountInMinor);
                            }
                        );
                        return;
                    }
                    await placeKlarnaOrder(res.authorization_token, amountInMinor);
                }
            );
        } catch (err: any) {
            setKlarnaError(err.message || 'Klarna authorisation failed.');
            setKlarnaAuthorizing(false);
        }
    };

    // Klarna: place order on backend with the real authorization_token
    const placeKlarnaOrder = async (authorizationToken: string, amountInMinor: number) => {
        try {
            const result = await createKlarnaOrder({
                authorizationToken,
                purchaseCurrency: f.currency || 'GBP',
                orderAmount: amountInMinor,
                orderLines: [{
                    name: `Flight ${f.origin} → ${f.destination}`,
                    quantity: 1,
                    unitPrice: amountInMinor,
                    totalAmount: amountInMinor,
                }],
            });
            navigate('/payment-success', {
                state: {
                    paymentMethod: 'klarna',
                    orderId: result.orderId,
                    totalPrice: convertPrice(totalPrice.toFixed(2), f.currency),
                    ...bookingPayload,
                },
            });
        } catch (err: any) {
            setKlarnaError(err?.response?.data?.error || 'Klarna payment failed.');
        } finally {
            setKlarnaAuthorizing(false);
            setIsProcessing(false);
        }
    };

    const formatCardNumber = (val: string) => {
        const digits = val.replace(/\D/g, '').slice(0, 16);
        return digits.replace(/(.{4})/g, '$1 ').trim();
    };

    const formatExpDate = (val: string) => {
        const digits = val.replace(/\D/g, '').slice(0, 4);
        if (digits.length > 2) return digits.slice(0, 2) + '/' + digits.slice(2);
        return digits;
    };

    // Card brand detection
    const getCardBrand = (num: string): { name: string; color: string } => {
        const d = num.replace(/\s/g, '');
        if (/^4/.test(d)) return { name: 'VISA', color: '#1a1f71' };
        if (/^5[1-5]/.test(d) || /^2[2-7]/.test(d)) return { name: 'Mastercard', color: '#eb001b' };
        if (/^3[47]/.test(d)) return { name: 'Amex', color: '#006fcf' };
        if (/^6(?:011|5)/.test(d)) return { name: 'Discover', color: '#ff6600' };
        return { name: '', color: '' };
    };
    const cardBrand = getCardBrand(cardNumber);

    const PAYMENT_METHODS: { key: PaymentMethod; icon: React.ReactNode; title: string; subtitle: string }[] = [
        {
            key: 'card', title: 'Mada / Credit / Debit Card', subtitle: 'Mada, VISA, Mastercard, Amex',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>,
        },
        {
            key: 'paypal', title: 'PayPal', subtitle: gatewayConfig.paypal ? 'Pay securely with PayPal' : 'Coming soon',
            icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944 2.56A.77.77 0 015.704 2h5.835c2.894 0 4.28 1.47 3.907 3.906-.484 3.158-2.593 4.837-5.544 4.837H8.15l-1.074 10.594zm13.282-14.69c-.794 4.156-3.396 6.356-7.22 6.356h-.71l-.95 6.397h-2.89l.16-1.062 1.685-11.283h2.16c3.16 0 5.696-1.02 6.326-3.877.234-1.06.054-1.89-.561-2.531z" /></svg>,
        },
        {
            key: 'klarna', title: 'Klarna', subtitle: gatewayConfig.klarna ? 'Pay now or Pay later' : 'Coming soon',
            icon: <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor"><path d="M4.592 2H2v20h2.592V2zm9.406 0c0 4.474-2.018 8.554-5.315 11.236L12.31 22H9.42l-3.42-8.764C8.6 10.666 10.5 6.692 10.5 2h3.498zm4.502 17.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM22 2h-3v20h3V2z" /></svg>,
        },
        {
            key: 'emi', title: 'Saudi Bank Instalments', subtitle: 'Tabby / Tamara / 0% Bank Plans',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg>,
        },
        {
            key: 'wallets', title: 'Wallets & STC Pay', subtitle: 'STC Pay, Apple Pay, Google Pay',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
        },
        {
            key: 'netbanking', title: 'SADAD / Saudi Banking', subtitle: 'Al Rajhi, SNB, Riyad, Alinma',
            icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
        },
    ];
    const isAvsValid = billingAddress.trim() !== '' && billingCity.trim() !== '' && billingPostcode.trim() !== '' && agreeTC;

    const renderAVSAndConsent = () => (
        <div className="pt-5 mt-5 border-t border-[#D4AF37]/15 animate-[fadeIn_0.3s_ease-out]">
            <h3 className="font-serif text-lg font-bold text-[#FBF8F1] mb-4 flex items-center gap-2">
                <svg className="w-4 h-4 text-[#D4AF37]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>
                Billing Address (AVS)
            </h3>
            <div className="space-y-4">
                <div>
                    <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">Street Address</label>
                    <input type="text" value={billingAddress} onChange={e => setBillingAddress(e.target.value)} onFocus={() => setIsCardFlipped(false)} placeholder="Olaya Street, Building 12" className="w-full bg-[#021A14] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#D4AF37] transition-all" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">City</label>
                        <input type="text" value={billingCity} onChange={e => setBillingCity(e.target.value)} onFocus={() => setIsCardFlipped(false)} placeholder="Riyadh" className="w-full bg-[#021A14] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#D4AF37] transition-all" />
                    </div>
                    <div>
                        <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">Postal Code</label>
                        <input type="text" value={billingPostcode} onChange={e => setBillingPostcode(e.target.value)} onFocus={() => setIsCardFlipped(false)} placeholder="12214" className="w-full bg-[#021A14] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 border border-[#D4AF37]/25 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[#D4AF37] transition-all uppercase" />
                    </div>
                </div>
            </div>

            <div className="bg-[#021A14] p-4 rounded-2xl border border-[#D4AF37]/20 mt-6 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                    <div className="mt-0.5">
                        <input type="checkbox" checked={agreeTC} onChange={e => setAgreeTC(e.target.checked)} className="w-[18px] h-[18px] rounded border-[#D4AF37]/40 bg-[#03281E] text-[#D4AF37] accent-[#D4AF37]" />
                    </div>
                    <span className="text-xs text-[#C7D6CF] leading-relaxed font-medium">
                        I accept the <a href="#" className="underline font-bold text-[#D4AF37]">Terms and Conditions</a>, <a href="#" className="underline font-bold text-[#D4AF37]">PDPL Privacy Policy</a>, and acknowledge airline fare rules regarding cancellations and changes. <span className="text-rose-400">*</span>
                    </span>
                </label>
                <label className="flex items-start gap-3 cursor-pointer">
                    <div className="mt-0.5">
                        <input type="checkbox" checked={agreeMarketing} onChange={e => setAgreeMarketing(e.target.checked)} className="w-[18px] h-[18px] rounded border-[#D4AF37]/40 bg-[#03281E] text-[#D4AF37] accent-[#D4AF37]" />
                    </div>
                    <span className="text-xs text-[#C7D6CF]/80 leading-relaxed font-medium">
                        Receive curated Saudi &amp; seasonal luxury fare alerts.
                    </span>
                </label>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen bg-[#021A14] arabian-lattice text-[#FBF8F1] font-sans relative overflow-x-hidden pb-20">
            <div className="fixed inset-0 z-0 pointer-events-none">
                <div className="absolute -top-32 right-0 w-[560px] h-[560px] bg-[#064E3B]/35 rounded-full blur-[160px]" />
                <div className="absolute bottom-0 left-0 w-[480px] h-[480px] bg-[#D4AF37]/10 rounded-full blur-[150px]" />
            </div>

            <div className="relative z-50"><Navbar /></div>
            <div className="relative z-40"><CheckoutHeader currentStep={5} /></div>

            {/* MAIN 3-COLUMN LAYOUT */}
            <main className="max-w-[1440px] mx-auto px-4 lg:px-8 py-8 relative z-10">
                <div className="flex flex-col lg:flex-row gap-6 items-start">

                    {/* —— LEFT COLUMN: Fare Summary + Flight + Trust —— */}
                    <div className="w-full lg:w-[320px] shrink-0 space-y-4">
                        <div className="editorial-card rounded-3xl overflow-hidden">
                            <button onClick={() => setShowFareSummary(!showFareSummary)} className="w-full p-5 flex items-center justify-between hover:bg-[#064E3B]/40 transition-colors">
                                <h2 className="font-serif text-xl font-bold text-[#FBF8F1]">Price Breakdown</h2>
                                <div className="flex items-center gap-2">
                                    <span className="text-lg font-black text-[#D4AF37]">{convertPrice(totalPrice.toFixed(2), f.currency)}</span>
                                    <svg className={`w-5 h-5 text-[#D4AF37] transition-transform ${showFareSummary ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                </div>
                            </button>
                            {showFareSummary && (
                                <div className="px-5 pb-5 border-t border-[#D4AF37]/15 space-y-3 pt-4">
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-[#C7D6CF]">Base Fare <span className="text-[#C7D6CF]/60">×{numPassengers} pax</span></span>
                                        <span className="font-semibold text-[#FBF8F1]">{convertPrice((basePrice * 0.82).toFixed(2), f.currency)}</span>
                                    </div>
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-[#C7D6CF]">Taxes &amp; Fees</span>
                                        <span className="font-semibold text-[#FBF8F1]">{convertPrice((basePrice * 0.18).toFixed(2), f.currency)}</span>
                                    </div>
                                    {addonTotal > 0 && (
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-[#C7D6CF]">Add-ons (seats, dining, bags)</span>
                                            <span className="font-semibold text-[#F3E5AB]">{convertPrice(addonTotal.toFixed(2), f.currency)}</span>
                                        </div>
                                    )}
                                    {cancFee > 0 && (
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="text-[#C7D6CF]">Cancellation Protection</span>
                                            <span className="font-semibold text-emerald-400">{convertPrice(cancFee.toFixed(2), f.currency)}</span>
                                        </div>
                                    )}
                                    <div className="flex items-center justify-between text-sm">
                                        <span className="text-[#C7D6CF]">Concierge Fee</span>
                                        <span className="font-semibold text-emerald-400 line-through">SAR 0.00</span>
                                    </div>
                                    <div className="border-t border-dashed border-[#D4AF37]/25 pt-3 mt-2">
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <div className="w-5 h-5 bg-[#D4AF37] rounded-full flex items-center justify-center"><svg className="w-3 h-3 text-[#021A14]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" /></svg></div>
                                                <span className="text-sm font-bold text-[#FBF8F1]">Total Amount</span>
                                            </div>
                                            <span className="font-serif text-2xl font-bold text-[#D4AF37]">{convertPrice(totalPrice.toFixed(2), f.currency)}</span>
                                        </div>
                                        <div className="text-[10px] text-[#C7D6CF]/65 mt-1 ml-7">All taxes included • Zero hidden charges</div>
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="editorial-card rounded-3xl p-5">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="font-serif text-lg font-bold text-[#FBF8F1]">Your Flight</h3>
                                <span className="text-[10px] text-[#D4AF37] bg-[#021A14] border border-[#D4AF37]/25 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider">{isMulticity ? 'Multi-City' : isRoundTrip ? 'Round Trip' : 'One Way'}</span>
                            </div>
                            <div className="space-y-4">
                                {(isMulticity && allLegs?.length > 0 ? allLegs : [f, returnFlight].filter(Boolean)).map((leg: any, idx: number) => (
                                    <div key={idx} className="border-b border-[#D4AF37]/15 last:border-0 pb-3 last:pb-0">
                                        <div className="text-xs font-medium text-[#D4AF37] mb-2">{leg.airlineCode} • {leg.flightNumbers}</div>
                                        <div className="flex items-center gap-3">
                                            <div className="w-8 h-8 rounded-lg bg-white p-0.5 flex items-center justify-center shrink-0">
                                                <img src={`https://images.kiwi.com/airlines/64/${leg.airlineCode}.png`} alt={leg.airlineCode} className="w-full h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).src = 'https://images.kiwi.com/airlines/64/TK.png'; }} />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center justify-between text-sm">
                                                    <span className="font-serif text-lg font-bold text-[#FBF8F1]">{leg.departureTime}</span>
                                                    <span className="text-[10px] text-[#C7D6CF]">{leg.duration}</span>
                                                    <span className="font-serif text-lg font-bold text-[#FBF8F1]">{leg.arrivalTime}</span>
                                                </div>
                                                <div className="flex items-center justify-between text-[11px] text-[#C7D6CF]/80">
                                                    <span>{leg.origin === 'RUH' ? 'Riyadh' : leg.origin === 'JED' ? 'Jeddah' : leg.origin === 'DEL' ? 'New Delhi' : leg.origin}</span>
                                                    <span>{leg.stops === 0 ? 'Non-Stop' : `${leg.stops} stop`}</span>
                                                    <span>{leg.destination === 'DXB' ? 'Dubai' : leg.destination === 'LHR' ? 'London Heathrow' : leg.destination === 'BOM' ? 'Mumbai' : leg.destination}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="border-t border-[#D4AF37]/15 pt-3 mt-3">
                                <h4 className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider mb-1">Travellers</h4>
                                {pax.map((p: any, i: number) => (
                                    <div key={i} className="text-xs text-[#C7D6CF] mb-0.5 last:mb-0">{i + 1}. {p.title} {p.firstName} {p.lastName}</div>
                                ))}
                            </div>
                        </div>

                        <div className="text-center py-3">
                            <div className="text-xs font-bold text-[#C7D6CF] mb-2">100% Protected Payment Desk</div>
                            <div className="flex justify-center items-center gap-2 flex-wrap">
                                {['mada ✓', 'VISA ✓', 'MasterCard', 'STC Pay', 'PayPal', 'SAMA / PCI DSS'].map(badge => (
                                    <div key={badge} className="bg-[#03281E] border border-[#D4AF37]/25 rounded-lg px-2.5 py-1.5 text-[10px] font-bold text-[#F3E5AB]">{badge}</div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* —— MIDDLE COLUMN: Payment Method Selector —— */}
                    <div className="w-full lg:w-[250px] shrink-0">
                        <div className="editorial-card rounded-3xl overflow-hidden">
                            {PAYMENT_METHODS.map((method) => (
                                <button
                                    key={method.key}
                                    onClick={() => setActiveMethod(method.key)}
                                    className={`w-full flex items-start gap-3 px-4 py-4 text-left transition-all border-l-4 ${activeMethod === method.key
                                        ? 'bg-[#D4AF37]/15 border-l-[#D4AF37] text-[#FBF8F1]'
                                        : 'border-l-transparent text-[#C7D6CF] hover:bg-[#064E3B]/40'
                                        }`}
                                >
                                    <div className={`mt-0.5 ${activeMethod === method.key ? 'text-[#D4AF37]' : 'text-[#C7D6CF]/60'}`}>{method.icon}</div>
                                    <div>
                                        <div className={`text-sm font-bold ${activeMethod === method.key ? 'text-[#F3E5AB]' : 'text-[#FBF8F1]'}`}>{method.title}</div>
                                        <div className="text-[11px] text-[#C7D6CF]/70 leading-tight mt-0.5">{method.subtitle}</div>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* —— RIGHT COLUMN: Dynamic Content —— */}
                    <div className="flex-1 min-w-0">
                        <div className="editorial-card rounded-3xl p-6 sm:p-8 min-h-[380px]">

                            {/* ═══ CREDIT/DEBIT CARD ═══ */}
                            {activeMethod === 'card' && (
                                <div>
                                    <style>{`
                                        .perspective-1000 { perspective: 1000px; }
                                        .transform-style-3d { transform-style: preserve-3d; }
                                        .backface-hidden { backface-visibility: hidden; }
                                    `}</style>

                                    <div className="perspective-1000 mb-8 shrink-0 max-w-[340px] mx-auto mt-2">
                                        <div className={`relative w-full h-48 transition-transform duration-700 transform-style-3d ${isCardFlipped ? '[transform:rotateY(180deg)]' : ''}`}>
                                            <div className="absolute w-full h-full bg-gradient-to-br from-[#021A14] via-[#064E3B] to-[#022C22] rounded-2xl shadow-2xl p-5 text-white flex flex-col justify-between backface-hidden border border-[#D4AF37]/45">
                                                <div className="flex justify-between items-start">
                                                    <svg className="w-10 h-10 opacity-90 text-[#D4AF37]" viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2" y="5" width="20" height="14" rx="2" strokeWidth="2" /><path d="M2 10h20" strokeWidth="2" /></svg>
                                                    <div className="text-right text-[10px] font-bold tracking-widest text-[#F3E5AB]">MADA / CREDIT CARD</div>
                                                </div>
                                                <div>
                                                    <div className="text-xl font-mono tracking-[0.15em] mb-3 text-[#FBF8F1]">
                                                        {cardNumber || '•••• •••• •••• ••••'}
                                                    </div>
                                                    <div className="flex justify-between items-end">
                                                        <div className="uppercase tracking-widest text-xs max-w-[180px] truncate text-[#C7D6CF]">
                                                            {cardHolder || 'CARD HOLDER'}
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <div className="text-sm font-mono text-[#F3E5AB]">{expDate || 'MM/YY'}</div>
                                                            {cardBrand.name && <span className="text-xs font-black px-2 py-0.5 rounded bg-[#D4AF37] text-[#021A14]">{cardBrand.name}</span>}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="absolute w-full h-full bg-gradient-to-tr from-[#021A14] to-[#064E3B] rounded-2xl shadow-2xl text-white backface-hidden [transform:rotateY(180deg)] border border-[#D4AF37]/45">
                                                <div className="w-full h-10 bg-black/80 mt-6 pointer-events-none" />
                                                <div className="px-5 mt-5">
                                                    <div className="bg-[#FBF8F1] h-8 rounded text-right px-3 text-slate-900 font-mono text-sm leading-8 tracking-widest">
                                                        {cvv || '•••'}
                                                    </div>
                                                    <div className="text-right text-[9px] text-[#C7D6CF]/70 mt-1.5 uppercase tracking-widest">Security Code</div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] mb-5 border-b border-[#D4AF37]/15 pb-3">Card Information</h3>
                                    <div className="space-y-5">
                                        <div className="relative">
                                            <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">Name on Card</label>
                                            <input
                                                type="text"
                                                value={cardHolder}
                                                onChange={e => setCardHolder(e.target.value.toUpperCase())}
                                                onFocus={() => setIsCardFlipped(false)}
                                                placeholder="FULL NAME ON CARD"
                                                className="w-full bg-[#021A14] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 border border-[#D4AF37]/25 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-[#D4AF37] transition-all uppercase"
                                            />
                                        </div>

                                        <div className="relative">
                                            <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">Card Number</label>
                                            <div className="relative">
                                                <input
                                                    type="text"
                                                    value={cardNumber}
                                                    onChange={e => setCardNumber(formatCardNumber(e.target.value))}
                                                    onFocus={() => setIsCardFlipped(false)}
                                                    placeholder="0000 0000 0000 0000"
                                                    className="w-full bg-[#021A14] text-[#FBF8F1] placeholder:text-[#C7D6CF]/40 border border-[#D4AF37]/25 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-[#D4AF37] transition-all pr-24 font-mono"
                                                />
                                                {cardBrand.name && (
                                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-black px-2.5 py-1 rounded-lg bg-[#D4AF37] text-[#021A14]">
                                                        {cardBrand.name}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">Exp. Date (MM/YY)</label>
                                                <input
                                                    type="text"
                                                    value={expDate}
                                                    onChange={e => setExpDate(formatExpDate(e.target.value))}
                                                    onFocus={() => setIsCardFlipped(false)}
                                                    placeholder="MM/YY"
                                                    className="w-full bg-[#021A14] text-[#FBF8F1] border border-[#D4AF37]/25 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-[#D4AF37] transition-all placeholder-[#C7D6CF]/40 font-mono"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-bold text-[#D4AF37] mb-1.5 block uppercase tracking-wider">CVV</label>
                                                <input
                                                    type="password"
                                                    maxLength={4}
                                                    value={cvv}
                                                    onChange={e => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                                    onFocus={() => setIsCardFlipped(true)}
                                                    placeholder="•••"
                                                    className="w-full bg-[#021A14] text-[#FBF8F1] border border-[#D4AF37]/25 rounded-xl px-4 py-3.5 text-sm focus:outline-none focus:border-[#D4AF37] transition-all placeholder-[#C7D6CF]/40 font-mono"
                                                />
                                            </div>
                                        </div>

                                        <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                                            <div onClick={() => setSaveCard(!saveCard)} className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${saveCard ? 'bg-[#D4AF37] border-[#D4AF37]' : 'border-[#D4AF37]/40 bg-[#021A14]'}`}>
                                                {saveCard && <svg className="w-3 h-3 text-[#021A14]" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>}
                                            </div>
                                            <span className="text-xs text-[#C7D6CF]">Save card securely for faster checkout</span>
                                        </label>

                                        {renderAVSAndConsent()}

                                        <button
                                            onClick={handlePay}
                                            disabled={isProcessing || cardNumber.length < 15 || expDate.length < 5 || cvv.length < 3 || cardHolder.trim() === '' || !isAvsValid}
                                            className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2 text-xs uppercase tracking-[0.2em] mt-6"
                                        >
                                            {isProcessing ? (
                                                <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" /></svg> Authorizing Payment...</>
                                            ) : (
                                                <>Securely Pay {convertPrice(totalPrice.toFixed(2), f.currency)}</>
                                            )}
                                        </button>
                                    </div>
                                </div>
                            )}

                            {/* ═══ EMI / INSTALLMENTS ═══ */}
                            {activeMethod === 'emi' && (
                                <div>
                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] mb-4">Flexible Bank Installments</h3>
                                    <div className="flex gap-2 mb-5">
                                        <button onClick={() => setEmiTab('credit')} className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${emiTab === 'credit' ? 'border-[#D4AF37] text-[#021A14] bg-[#D4AF37]' : 'border-[#D4AF37]/25 text-[#C7D6CF] bg-[#021A14]'}`}>Credit Card</button>
                                        <button onClick={() => setEmiTab('debit')} className={`flex-1 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider border transition-all ${emiTab === 'debit' ? 'border-[#D4AF37] text-[#021A14] bg-[#D4AF37]' : 'border-[#D4AF37]/25 text-[#C7D6CF] bg-[#021A14]'}`}>Debit / Mada Card</button>
                                    </div>

                                    <div className="space-y-2">
                                        {BANKS.map(bank => (
                                            <div key={bank.name}>
                                                <button
                                                    onClick={() => setSelectedBank(selectedBank === bank.name ? null : bank.name)}
                                                    className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border ${selectedBank === bank.name ? 'bg-[#021A14] border-[#D4AF37]' : 'bg-[#021A14]/60 border-[#D4AF37]/20 hover:border-[#D4AF37]/50'}`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 bg-[#D4AF37] rounded-full flex items-center justify-center text-[#021A14] text-sm font-black">{bank.name[0]}</div>
                                                        <div className="text-left">
                                                            <div className="text-sm font-bold text-[#FBF8F1]">{bank.name}</div>
                                                            <div className="text-[11px] text-[#C7D6CF]/75">From {bank.emiFrom}</div>
                                                        </div>
                                                    </div>
                                                    <svg className={`w-4 h-4 text-[#D4AF37] transition-transform ${selectedBank === bank.name ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                                                </button>
                                                {selectedBank === bank.name && (
                                                    <div className="px-2 pt-3 pb-4">
                                                        {renderAVSAndConsent()}
                                                        <button
                                                            onClick={handlePay}
                                                            disabled={isProcessing || !isAvsValid}
                                                            className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 text-xs uppercase tracking-widest mt-6"
                                                        >
                                                            {isProcessing ? 'Processing...' : `Setup Plan & Pay ${convertPrice(totalPrice.toFixed(2), f.currency)}`}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* ═══ WALLETS ═══ */}
                            {activeMethod === 'wallets' && (
                                <div className="space-y-3">
                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] mb-4">Digital Wallets (STC Pay / Apple Pay)</h3>
                                    {WALLETS.map(wallet => (
                                        <div key={wallet.name}>
                                            <button
                                                onClick={() => setSelectedWallet(wallet.name)}
                                                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border ${selectedWallet === wallet.name ? 'bg-[#021A14] border-[#D4AF37]' : 'bg-[#021A14]/60 border-[#D4AF37]/20 hover:border-[#D4AF37]/50'}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-[#03281E] border border-[#D4AF37]/25 rounded-full flex items-center justify-center text-xl">{wallet.logo}</div>
                                                    <span className="text-sm font-bold text-[#FBF8F1]">{wallet.name}</span>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedWallet === wallet.name ? 'border-[#D4AF37]' : 'border-[#D4AF37]/40'}`}>
                                                    {selectedWallet === wallet.name && <div className="w-2.5 h-2.5 bg-[#D4AF37] rounded-full" />}
                                                </div>
                                            </button>
                                            {selectedWallet === wallet.name && (
                                                <div className="px-2 pt-3 pb-4">
                                                    {renderAVSAndConsent()}
                                                    <button
                                                        onClick={handlePay}
                                                        disabled={isProcessing || !isAvsValid}
                                                        className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 text-xs uppercase tracking-widest mt-6"
                                                    >
                                                        {isProcessing ? 'Processing...' : `Pay via ${wallet.name}`}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* ═══ NET BANKING ═══ */}
                            {activeMethod === 'netbanking' && (
                                <div className="space-y-3">
                                    <h3 className="font-serif text-xl font-bold text-[#FBF8F1] mb-4">Saudi Direct Bank Transfer</h3>
                                    {NET_BANKS.map(bank => (
                                        <div key={bank.name}>
                                            <button
                                                onClick={() => setSelectedNetBank(bank.name)}
                                                className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all border ${selectedNetBank === bank.name ? 'bg-[#021A14] border-[#D4AF37]' : 'bg-[#021A14]/60 border-[#D4AF37]/20 hover:border-[#D4AF37]/50'}`}
                                            >
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 bg-[#D4AF37] rounded-full flex items-center justify-center text-[#021A14] text-sm font-black">{bank.name[0]}</div>
                                                    <span className="text-sm font-bold text-[#FBF8F1]">{bank.name}</span>
                                                </div>
                                                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${selectedNetBank === bank.name ? 'border-[#D4AF37]' : 'border-[#D4AF37]/40'}`}>
                                                    {selectedNetBank === bank.name && <div className="w-2.5 h-2.5 bg-[#D4AF37] rounded-full" />}
                                                </div>
                                            </button>
                                            {selectedNetBank === bank.name && (
                                                <div className="px-2 pt-3 pb-4">
                                                    {renderAVSAndConsent()}
                                                    <button
                                                        onClick={handlePay}
                                                        disabled={isProcessing || !isAvsValid}
                                                        className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 text-xs uppercase tracking-widest mt-6"
                                                    >
                                                        {isProcessing ? 'Processing...' : `Proceed to ${bank.name}`}
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* ═══ PAYPAL ═══ */}
                            {activeMethod === 'paypal' && (
                                <div>
                                    <div className="flex items-center gap-3 mb-5">
                                        <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center">
                                            <svg className="w-8 h-8 text-[#003087]" viewBox="0 0 24 24" fill="currentColor">
                                                <path d="M7.076 21.337H2.47a.641.641 0 01-.633-.74L4.944 2.56A.77.77 0 015.704 2h5.835c2.894 0 4.28 1.47 3.907 3.906-.484 3.158-2.593 4.837-5.544 4.837H8.15l-1.074 10.594zm13.282-14.69c-.794 4.156-3.396 6.356-7.22 6.356h-.71l-.95 6.397h-2.89l.16-1.062 1.685-11.283h2.16c3.16 0 5.696-1.02 6.326-3.877.234-1.06.054-1.89-.561-2.531z" />
                                            </svg>
                                        </div>
                                        <div>
                                            <h3 className="font-serif text-xl font-bold text-[#FBF8F1]">Pay with PayPal</h3>
                                            <p className="text-xs text-[#C7D6CF]">Redirect securely to authorize your PayPal wallet or card.</p>
                                        </div>
                                    </div>

                                    <div className="bg-[#021A14] border border-[#D4AF37]/25 rounded-2xl p-4 mb-5">
                                        <p className="text-xs text-[#C7D6CF]">Settle seamlessly in USD with PayPal Buyer Protection. Zero card details are stored by Arabia Beyond.</p>
                                    </div>

                                    {paypalError && (
                                        <div className="bg-rose-500/15 border border-rose-500/35 rounded-xl p-4 mb-5 text-sm text-rose-300">
                                            {paypalError}
                                        </div>
                                    )}

                                    <button
                                        onClick={handlePaypalPay}
                                        disabled={isProcessing}
                                        className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 flex items-center justify-center gap-3 text-xs uppercase tracking-widest"
                                    >
                                        {isProcessing ? 'Redirecting to PayPal...' : `Pay ${convertPrice(totalPrice.toFixed(2), f.currency)} with PayPal`}
                                    </button>
                                </div>
                            )}

                            {/* ═══ TABBY / TAMARA / KLARNA ═══ */}
                            {activeMethod === 'klarna' && (
                                <div>
                                    <div className="flex items-center gap-3 mb-5">
                                        <div className="w-14 h-14 bg-[#D4AF37] rounded-2xl flex items-center justify-center text-[#021A14] font-black text-xl">K</div>
                                        <div>
                                            <h3 className="font-serif text-xl font-bold text-[#FBF8F1]">Flexible Pay-Over-Time (Klarna / Tabby)</h3>
                                            <p className="text-xs text-[#C7D6CF]">Split your itinerary balance into flexible instalments.</p>
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-3 gap-3 mb-5">
                                        {[
                                            { title: 'Pay Now', desc: 'Settle in full', icon: '💳' },
                                            { title: 'Pay in 30d', desc: 'Deferred billing', icon: '📅' },
                                            { title: '4 Payments', desc: 'Interest-free splits', icon: '✦' },
                                        ].map(opt => (
                                            <div key={opt.title} className="bg-[#021A14] rounded-2xl p-3 text-center border border-[#D4AF37]/20">
                                                <div className="text-xl mb-1">{opt.icon}</div>
                                                <div className="text-xs font-bold text-[#F3E5AB]">{opt.title}</div>
                                                <div className="text-[10px] text-[#C7D6CF]/70 mt-0.5">{opt.desc}</div>
                                            </div>
                                        ))}
                                    </div>

                                    {klarnaError && (
                                        <div className="bg-rose-500/15 border border-rose-500/35 rounded-xl p-4 mb-5 text-sm text-rose-300">
                                            {klarnaError}
                                        </div>
                                    )}

                                    {!klarnaClientToken ? (
                                        <button
                                            onClick={handleKlarnaInit}
                                            disabled={klarnaLoading}
                                            className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 flex items-center justify-center gap-3 text-xs uppercase tracking-widest"
                                        >
                                            {klarnaLoading ? 'Loading Flexible Plan...' : `Continue — ${convertPrice(totalPrice.toFixed(2), f.currency)}`}
                                        </button>
                                    ) : (
                                        <div>
                                            <div id="klarna-payments-container" ref={klarnaContainerRef} className="mb-4 min-h-[60px] rounded-xl overflow-hidden bg-white p-2" />
                                            {!klarnaWidgetLoaded && !klarnaError && (
                                                <div className="bg-[#021A14] border border-[#D4AF37]/25 rounded-xl p-4 mb-4 text-sm text-[#C7D6CF] flex items-center gap-2">
                                                    Loading payment schedule…
                                                </div>
                                            )}
                                            {klarnaWidgetLoaded && (
                                                <button
                                                    onClick={handleKlarnaAuthorize}
                                                    disabled={klarnaAuthorizing || isProcessing}
                                                    className="w-full bg-[#D4AF37] hover:bg-[#c49b2a] text-[#021A14] font-black py-4 rounded-xl shadow-lg transition-all disabled:opacity-40 text-xs uppercase tracking-widest"
                                                >
                                                    {klarnaAuthorizing || isProcessing ? 'Authorizing…' : `Authorize & Pay ${convertPrice(totalPrice.toFixed(2), f.currency)}`}
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
