# HousingBridge sign-in pilot

## Optional Facebook sign-in

Create a Meta developer app and configure Facebook Login with the email permission. In Meta's valid OAuth redirect URIs, enter the callback shown in the Supabase Facebook provider panel, typically `https://<project-ref>.supabase.co/auth/v1/callback`. Enter the Meta app ID and secret in Supabase's Facebook provider settings and enable it. Configure Meta app access for your test users before testing.

Set `HB_PILOT_FACEBOOK_ENABLED=1` in the HousingBridge pilot environment after configuring the provider. Redeploy and test both account entry pages. Keep the existing HousingBridge `/pilot/callback` in Supabase's redirect allowlist. Never put the Meta app secret in client code or Git. [Supabase Facebook setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-facebook)

The pilot provides a real HousingBridge identity through Supabase Auth. The pilot account shows your verified email and optional phone status. The sample rental assistance workflow uses separate synthetic accounts and local SQLite. Use sample information in rental forms.

Use **Sign in** (`/pilot`) to email a code to an existing account or **Sign up** (`/pilot/sign-up`) to start email enrolment. Both pages support Google, which creates a HousingBridge account on the first authorized Google sign-in when provider enrolment is enabled. Both email flows verify the six-digit code before opening the account.

## Staging provider setup

The [staging preview](https://housingbridge-staging.vercel.app/) uses the dedicated `HousingBridge Staging Auth` project for sign-in. Supabase Auth allows `https://housingbridge-staging.vercel.app/pilot/callback`. Google Cloud needs the Web application client origin `https://housingbridge-staging.vercel.app` and the authorized redirect URI `https://bcowpkifyzbtvuhnvfrg.supabase.co/auth/v1/callback`. Store the Google client secret in the staging Supabase Google provider panel.

The staging Supabase project starts with link-only email templates. On Free, configure a [custom SMTP provider](https://supabase.com/docs/guides/auth/auth-smtp) or [Send Email hook](https://supabase.com/docs/guides/auth/auth-hooks/send-email-hook) to deliver six-digit codes. Keep delivery credentials in Supabase. The Vercel project has the dedicated Auth URL, publishable key and pilot origin. Enable `HB_PILOT_ENABLED` only for a deployment with working providers and test it at `/pilot` on the canonical staging host.

## Set up Google and email

1. Create a Supabase project for HousingBridge. Copy the Project URL and the **publishable key** from its connection settings. Use the publishable key in the app environment. Keep Google, email, and SMS provider secrets in the provider dashboards.
2. Choose one pilot origin. Use `http://localhost:3108` for local testing or the approved HTTPS origin for invited testers. In Supabase Auth URL Configuration, set **Site URL** to that origin and allow the exact HousingBridge callback URL, for example `http://localhost:3108/pilot/callback`.
3. In Google Cloud, create a Web application OAuth client. Add the pilot origin to its authorized JavaScript origins. Use the callback URL from the **Google provider panel in Supabase** as the Google authorized redirect URI. Add the Google client ID and secret to that Supabase panel and enable Google. Add your test Google accounts to the OAuth audience if the consent screen is in testing mode. [Google provider setup](https://supabase.com/docs/guides/auth/social-sign-in/auth-google)
4. Enable the Email provider and new-user registration for the intended pilot audience. In **Magic link or OTP** and **Confirm sign up**, use `{{ .Token }}` in the email body to send a code and remove any magic-link button. Keep the code length at six digits. For external testers, configure custom SMTP in Supabase and verify the sender with your email provider. [Email code setup](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
5. In the pilot environment only, set these values and restart the app. The local pilot URL is `http://localhost:3108/pilot` if you use the example origin. Run `pnpm exec next dev --hostname 127.0.0.1 --port 3108` for a local development check.

```dotenv
HB_PILOT_ENABLED=1
HB_PILOT_SITE_URL=http://localhost:3108
HB_SUPABASE_URL=https://your-project.supabase.co
HB_SUPABASE_PUBLISHABLE_KEY=sb_publishable_replace_me
HB_PILOT_PHONE_VERIFICATION=0
```

Use Google in one browser profile and email in another. Check that an invalid code leaves you signed out, that the correct code opens **Your HousingBridge pilot account**, and that signing out redirects an account revisit to the sign-in page.

## Add optional phone verification

1. Create a Twilio Verify service and enable SMS for the countries you intend to test. In Supabase Auth, enable **Phone MFA**, keep the phone code length at six digits, and select Twilio Verify in the SMS provider settings and enter the Twilio Account SID, Auth Token, and Verify Service SID. Keep those settings in Supabase. [Supabase phone factors and SMS provider setup](https://supabase.com/docs/guides/auth/auth-mfa/phone)
2. Set `HB_PILOT_PHONE_VERIFICATION=1` in the pilot environment and restart it. Sign in with Google or email, then choose **Verify phone by text** on the pilot account page. Enter a number with its country code, request the text, and enter the code.
3. Verify that the account changes to **Verified** only after the correct code. Phone verification confirms access to the number. Google and email remain the pilot sign-in methods.

To connect a live pilot, provide the pilot origin, Supabase Project URL, and publishable key. Enter the Google client secret, SMTP credentials, and any Twilio secrets directly in Supabase. A tester with an authorized Google account, inbox, and SMS-capable phone can verify delivery in the corresponding provider flow.
