# StrømPlus

Web version of [StrømPlus](https://stromplus.dk): Danish electricity prices with your own meter data, a device planner and a pricing guide. Requires Node 22.18+ (tested on 26), npm and internet access.

```sh
npm ci
npm run dev
```

Open [StrømPlus](http://127.0.0.1:5176/). The dev server uses port 5176 and stops rather than switching ports if it is busy. `npm test` runs offline tests, `npm run build` type-checks and bundles, and `npm run preview` serves the build with the local API middleware (static files alone won't work). No database, cloud account or credentials are needed.

## Pages

- **Prices** has two tabs: **Spot price** and **My price · MitID** (your meter's tariffs). When connected, a one-line strip shows the address, supplier and grid company.
  - **Clock:** styled like Strøm+. Rays are coloured by the day's price thirds, and their length shows the price, so expensive quarters are taller. A glow sits behind a big coloured price, and a green wedge with a time tag marks the best hour in the next 12 hours. "Best time" and "Avoid" chips sit underneath.
  - **On load:** the hand sweeps from 00:00 to now, and earlier quarters then fade slightly.
  - **Daily chart:** a 1-hour or 15-minute view with hover tooltips.
  - **Breakdown:** a kr table showing spot, grid tariff with a Low, High or Peak load badge, system and electricity tax, VAT, supplier markup and total.
  - **Fits one screen:** clock and chart fit at 1280×800.
- **My usage** follows the Strøm+ Usage screen:
  - **Total:** kWh and kr, with the cheap/normal/expensive split. Each hour is ranked against the rest of its own day.
  - **Bars:** stacked by month or year, in kWh or kr. Tap a bar to select that period.
  - **Where the money went:** spot, grid and tax, supplier add-on, and fixed fees, each with its share.
  - **Lists:** a month-by-month table and your typical day.
  - **Sidebar:** the connection card and your supplier's add-on (kr/kWh) and monthly fee.
  - **How it's costed:** each metered hour uses that hour's historic spot price and today's tariffs. The grid subscription comes from Eloverblik.
- **How it works**: the pricing guide (DK1/DK2, who does what, grid tariff by hour, examples).

The planner is hidden for now; its code stays in `src/Planner.tsx`.

## MitID and Eloverblik

A personal app can't sign you in with MitID directly. Only third parties registered with Energinet (CVR and agreement) can use the MitID consent redirect. The official personal route is used instead:

1. Log in at [eloverblik.dk](https://eloverblik.dk/welcome) with MitID (private).
2. Go to Datadeling → Opret token, then Kopier til udklipsholder.
3. Paste the token here. The browser calls the [Customer API](https://api.eloverblik.dk/customerapi/index.html) directly. It syncs meter details, supplier, grid company, tariffs, and monthly and hourly consumption, with a step-by-step checklist.

The token is valid for a year and can be deleted in Eloverblik at any time. By default it is kept in memory only. Tick "Stay connected" to keep it in session storage until the tab closes. Never enter MitID credentials here. Access is localhost-only.

## Sources and limits

- [Energinet DayAheadPrices](https://api.energidataservice.dk/meta/dataset/DayAheadPrices): live prices are cached for 5 minutes, the 400-day history (about 1.6 MB) for 6 hours. Failed loads retry after a minute.
- [DataHub price list](https://api.energidataservice.dk/meta/dataset/DatahubPricelist) `Nettarif C`, cached for 24 hours.
- Energinet 11.5 øre/kWh (2026) and 10.5 (2027), plus electricity tax 0.8 øre, before VAT. See the links in the guide.
- The guide's photos are AI-generated illustrations.
- Prices are estimates for spot-based contracts, not invoices. Subscriptions are excluded. Eloverblik returns current tariffs only, so past costs use today's tariffs.
- Check the [data terms](https://www.energidataservice.dk/terms-and-conditions) before any public use.

Price calculations and clock design adapted from [Strøm+](https://github.com/majidkabir/strom-plus/tree/a8d57117e74496b7dae1635a072bfac882fd4f76), Copyright (c) 2026 Majid Ghafouri, [MIT](https://github.com/majidkabir/strom-plus/blob/a8d57117e74496b7dae1635a072bfac882fd4f76/LICENSE).

## Privacy

No cookies, analytics or trackers. The Eloverblik token lives only in the tab's memory, or in `sessionStorage` if the user ticks "Stay connected". It is sent only to `api.eloverblik.dk`, straight from the browser. Meter data stays in memory. Preferences go in `localStorage`. The only server-side code fetches public Energinet data. The in-app **Privacy & data** page (footer link) says the same in English and Danish. Keep it in sync with the code.

## Deploy

The live site runs on AWS (S3, CloudFront and a small Lambda for the price files). Its infrastructure code is kept privately by the maintainers and isn't part of this repository. This repo provides:

- `npm run build`: the static site in `dist/`. A strict CSP `<meta>` tag is added at build time.
- `npm run build:lambda`: the price job (`server/lambda.ts`, reusing `server/feeds.ts`), bundled to `build/lambda/handler.mjs`. It publishes public Energinet data as JSON under `/api/` in the site bucket. Test it locally: `LOCAL_OUT=/tmp/out node -e "import('./build/lambda/handler.mjs').then(m => m.handler({ job: 'prices' }))"`.

## Contributing

Pull requests are welcome. Read [CONTRIBUTING](https://github.com/stromplus/.github/blob/main/CONTRIBUTING.md); report security problems privately ([SECURITY](https://github.com/stromplus/.github/blob/main/SECURITY.md)). The iOS and Android apps live in [strom-plus](https://github.com/stromplus/strom-plus) and [strom-plus-android](https://github.com/stromplus/strom-plus-android).

## Licence

[MIT](LICENSE). The licence covers the code, not the StrømPlus name or logo. Parts adapted from Strøm+ keep their notice in [STROM-PLUS-LICENSE](STROM-PLUS-LICENSE).
