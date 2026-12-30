import type { Key } from "./i18n/translate";

/** Turns a Supabase error into a text for the person using the site. */
export function explain(error: { code?: string; message: string }): Key {
  switch (error.code) {
    case "42501":
    case "PGRST301":
    case "PGRST303":
      return "error.access";
    case "42883":
    case "PGRST202":
      return "error.migration";
    case "invalid_credentials":
      return "error.credentials";
    case "email_not_confirmed":
      return "error.notConfirmed";
    case "user_already_exists":
    case "email_exists":
      return "error.exists";
    case "email_address_not_authorized":
    case "over_email_send_rate_limit":
      return "error.emailSetup";
    case "over_request_rate_limit":
      return "error.tooMany";
    case "weak_password":
      return "error.weakPassword";
    case "same_password":
      return "error.samePassword";
    default:
      console.error(error);
      return "error.unknown";
  }
}
