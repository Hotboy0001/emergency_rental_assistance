# Customer support on staging

HousingBridge uses Tawk.to for public customer-care chat. The general support
number is +1-916-388-4931. HousingBridge staff must arrange and cover the
24/7 shifts themselves.

## Configure

1. In Tawk.to Administration, open Chat Widget and copy the public property
   and widget IDs from the embed URL. Set `HB_TAWK_PROPERTY_ID` and
   `HB_TAWK_WIDGET_ID` in the HousingBridge staging project's Vercel
   environment and redeploy. No Tawk.to API key is needed.
2. Invite representatives in User Management. Each representative should
   sign in to the inbox or mobile app, enable notifications, and confirm
   browser or phone notification permissions. Set missed-chat and offline
   form email recipients in Mail Notifications.
3. Test from a separate browser or phone. Send a harmless message, confirm
   the on-duty representative receives an alert, and reply from the inbox.
   Check the reply reaches the visitor. Test the offline form and phone link
   with no agents online.

The hosted widget is restricted to public resource pages. Account, pilot,
and application routes start a fresh document when leaving chat-enabled
pages. If configuration or loading fails, the contact page remains available.
Keep passwords, codes, identity documents, and application details out of chat.
