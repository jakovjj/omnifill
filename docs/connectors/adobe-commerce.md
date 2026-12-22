# Adobe Commerce / Magento Open Source

Connect Adobe Commerce or Magento Open Source to Omnifill so paid sales orders can be pulled into your normalized order table. Omnifill supports Adobe Commerce on PaaS, on-premise installs, and Magento Open Source. Adobe Commerce as a Cloud Service is not supported yet.

## Prerequisites

You need a Magento admin account with permission to create integrations.

## Wizard-driven setup

1. In Omnifill, click **Connect Adobe Commerce**. The wizard opens with a Callback URL, an Identity Link URL, and a Store URL field.

   <!-- screenshot: omnifill-adobe-commerce-wizard -->

2. Enter your Store URL in Omnifill. Keep the wizard tab open.

3. In a new tab, log into Magento admin. Go to **System > Extensions > Integrations > Add New Integration**.

   <!-- screenshot: magento-integrations-add-new -->

4. Name the integration **Omnifill**. Paste the Callback URL and Identity Link URL from the Omnifill wizard. Enter your admin password if prompted.

   <!-- screenshot: magento-integration-info-tab -->

5. Open the **API** tab. Set **Resource Access** to **Custom** and select only:

   - Sales > Operations > Orders (read)
   - Stores > Settings > Configuration (read)

   This keeps access least-privilege and limits the blast radius if Omnifill is ever compromised.

   <!-- screenshot: magento-integration-api-scopes -->

6. Save the integration.

7. Click **Activate** on the integration row, then click **Allow** on the confirmation modal.

   <!-- screenshot: magento-integration-activate-allow -->

8. Switch back to the Omnifill wizard tab. The status should switch to **Connected** automatically. If it has not changed within about 10 seconds, use the troubleshooting notes below.

## Troubleshooting

- Wizard stuck on **Awaiting activation**: make sure you clicked **Activate** and then **Allow**. The Allow step is what sends activation details to Omnifill.
- Wizard shows **Connection test failed (403)**: the API scope is too narrow. Edit the integration and verify both scopes from step 5 are checked.
- Wizard shows **Connection test failed (could not reach store)**: the Store URL is wrong or the store is not publicly reachable.
- Setup expired: setup links last 24 hours. Click **Start over** in the wizard.

## What Omnifill can and cannot do

Omnifill reads sales orders only. It does not create invoices, shipments, or fulfillment writebacks yet. Omnifill polls Adobe Commerce every 15 minutes by default, and you can also sync manually from the Sources screen. This connector uses the default REST store view only; multi-store-view handling is a known limitation.
