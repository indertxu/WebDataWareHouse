// Enlaces externos de la web. Cámbialos aquí y se actualizan en todas partes.
// /next abre directamente el login de Atebiz Data (sin /next se abre el de Konsolidator).
export const APP_LOGIN_URL = 'https://nextdwh.atebiz.com/next'
export const REPORTING_URL = 'https://nextreporting.atebiz.com/'

// Formulario "Pide tu demo": guarda el email en Supabase (proyecto FinancialReportinDB, tabla demo_requests).
export const DEMO_REQUEST_URL = 'https://gmcawsapzkzmgrtiqebv.supabase.co/functions/v1/demo-request'

// Aviso de cookies: registra cada elección (anónima) en Supabase, tabla cookie_consents.
export const COOKIE_CONSENT_URL = 'https://gmcawsapzkzmgrtiqebv.supabase.co/functions/v1/cookie-consent'

// Textos legales (aviso legal, privacidad, cookies, términos): en la web de Atebiz.
export const LEGAL_URL = 'https://www.atebiz.com/legal'
