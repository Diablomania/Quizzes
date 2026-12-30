/** Turns a Supabase error into a sentence for the person using the site. */
export function explain(error: { code?: string; message: string }) {
  switch (error.code) {
    case "42501":
    case "PGRST301":
    case "PGRST303":
      return "You don't have access to this, or your session has ended. Sign in again.";
    case "invalid_credentials":
      return "Wrong email or password.";
    case "email_not_confirmed":
      return "Confirm your email first: open the link we sent you.";
    case "user_already_exists":
    case "email_exists":
      return "This email already has an account. Log in instead.";
    case "email_address_not_authorized":
    case "over_email_send_rate_limit":
      return "The confirmation email could not be sent. The site owner needs to set up email in Supabase.";
    case "over_request_rate_limit":
      return "Too many attempts. Wait a minute and try again.";
    case "weak_password":
      return "This password is too easy to guess. Choose a longer one.";
    case "same_password":
      return "This is your current password. Choose a different one.";
    default:
      console.error(error);
      return "Something went wrong and nothing was saved. Try again.";
  }
}
