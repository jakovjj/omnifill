<p align="center">
  <a href="https://omnifill.net"><img src=".github/readme/banner.webp" alt="Omnifill. Fulfillment ops, on autopilot." width="100%"></a>
</p>

<p align="center">
  <a href="https://dashboard.omnifill.net"><img src=".github/readme/button-start.png" alt="Get started free" height="44"></a>&nbsp;
  <a href="https://omnifill.net/warehouses"><img src=".github/readme/button-warehouses.png" alt="For warehouses" height="44"></a>&nbsp;
  <a href="https://omnifill.net/docs"><img src=".github/readme/button-docs.png" alt="Read the docs" height="44"></a>
</p>

<br>

You sell in a few places. Your warehouse wants one file, in its own format, with no mistakes in it.

Omnifill sits in between. It brings your orders together, checks each one, and sends every warehouse exactly the file it imports.

<img src=".github/readme/orders.webp" alt="The Orders page, with orders from several sources, where they ship, and their status" width="100%">

<br>

## <img src=".github/readme/icon-plug.svg" alt="" width="34" align="top">&nbsp; All your orders in one place

Connect your stores and payment accounts, or upload a file. New orders come in on their own.

<p>
  <img src="assets/payment_processors/logo/stripe.webp" alt="Stripe" title="Stripe" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/paypal.webp" alt="PayPal" title="PayPal" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/shopify.webp" alt="Shopify" title="Shopify" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/woocommerce.webp" alt="WooCommerce" title="WooCommerce" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/adobe_commerce.webp" alt="Adobe Commerce" title="Adobe Commerce" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/kickstarter.webp" alt="Kickstarter" title="Kickstarter" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/gamefound.webp" alt="Gamefound" title="Gamefound" height="34">&nbsp;&nbsp;&nbsp;
  <img src="assets/payment_processors/logo/indiegogo.webp" alt="Indiegogo" title="Indiegogo" height="34">
</p>

## <img src=".github/readme/icon-pin.svg" alt="" width="34" align="top">&nbsp; Mistakes caught before they ship

A wrong postal code, a likely duplicate, a payment that never went through. Omnifill tells you what is wrong and suggests a fix. It changes an address only when you say yes, or when you have allowed your AI to do it.

<img src=".github/readme/fix.webp" alt="Orders that need a fix, each with the reason next to it" width="100%">

## <img src=".github/readme/icon-truck.svg" alt="" width="34" align="top">&nbsp; Sent the way your warehouse likes it

Choose which countries and products each warehouse takes, and which columns its file needs. Download the file, or have it delivered. Omnifill remembers what it already sent, so nothing goes out twice.

## <img src=".github/readme/icon-bot.svg" alt="" width="34" align="top">&nbsp; An assistant that does the work

Ask the Ops Agent what is ready to ship, or paste a customer's email and let it add the order. You can also connect Claude, Codex, and other AI tools.

## <img src=".github/readme/icon-warehouse.svg" alt="" width="34" align="top">&nbsp; Warehouses get their own side

They pick up batches from all their clients in one format and mark orders shipped. They never see a client's store or payment accounts.

<img src=".github/readme/warehouse.webp" alt="The warehouse side, with a batch from a client" width="100%">

<br>

## Price

**Free up to 50 orders a month.** After that, [plans](https://omnifill.net/pricing) start at $29 a month. Or run it yourself.

<details>
<summary><b>Run it yourself</b></summary>

<br>

You need [Node.js 22](https://nodejs.org) or newer.

```bash
git clone https://github.com/jakovjj/omnifill.git
cd omnifill
cp .env.example .env
openssl rand -base64 32
```

Put the line that the last command prints into `.env`, as `OMNIFILL_ENCRYPTION_KEY`. It keeps your connected accounts encrypted. Then start it:

```bash
cd server
npm install
npm start
```

The server runs on port 3004. Everything is stored in one SQLite file, so there is no database to set up. The pages themselves are in `public`: point a web server such as Apache or Caddy at that folder and send `/api` to port 3004.

After you change the pages, rebuild them from the main folder:

```bash
npm run build:homepage
npm run build:dashboard
npm run build:partner-dashboard
npm test
```

</details>

<details>
<summary><b>What is in each folder</b></summary>

<br>

| Folder | What it holds |
| --- | --- |
| `server` | The server and its tests |
| `assets/dashboard` | The seller dashboard |
| `assets/partner-dashboard` | The warehouse side |
| `resources` | Guides on the website |
| `addrcheck` | Extra address rules |

</details>

## Questions

Write to [contact@omnifill.net](mailto:contact@omnifill.net). Found a security problem? Please read [SECURITY.md](SECURITY.md) first.

## License

Omnifill is open source under the [AGPL-3.0](LICENSE). Use it, change it, host it. If you offer a changed version to others as a service, share your changes too.

The Omnifill name and logo, other companies' logos, and the photos are not part of that license. Libraries and icons made by others keep their own.

<br>

<p align="center">Made in the EU by <a href="https://jakov.jandric.com">Jakov Jandrić</a></p>
