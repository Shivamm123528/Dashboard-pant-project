<img alt="Flowlytics" src="assets/flowlytics.png" width="60">

# Flowlytics

Six-month demand and fabric planning for The Pant Project, built by Shivam Tomar. The demo uses simulated sales, stock and deliveries. No company orders or commitments are represented.

[Open the Streamlit app](https://flowlytics.streamlit.app/) · [See the delivery test](docs/shortfall.png)

![Overview of the forecast, immediate fill target and production plan](docs/overview.png)

## A one-minute walkthrough

1. Open the immediate fill card. The sample filled 97.10% of requests. At the same volume, the proposed 98% target would require 4,163 more immediate fills. Inspect the five variants with the most missed requests.
2. Check the stock limit. The example uses 17.18%, the historical share of stock above 30 days of recent sales. Each city, channel and SKU has its own daily rate based on the latest three months. The sales history buttons change the fill period. Stock stays tied to the final month.
3. Select **If 20% fewer pairs arrive**. Fabric requirements rise from 48,150 m to 91,550 m. Check the price difference before booking cloth. Export either the SKU plan or the fabric order.
4. Upload the four monthly files together to replace the sample. Reference targets remain visible. The daily upload uses a simpler projection because its file does not include customer requests, fabric or supplier deliveries.

Open **Flowlytics.html** locally for an offline demonstration, or rebuild that file with `python build.py`. The Streamlit app reads the source assets directly.

## Update a GitHub deployment

1. Extract the ZIP locally. Open the GitHub repository connected to Streamlit. Upload the extracted contents to the same branch and directory as the old app.py. Preserve assets/ and data/. Replace existing files with the new versions. Upload the files inside the archive, not the ZIP.
2. Keep all files in assets/ and data/, including the logo, service.js and flow.css. Keep app.py and requirements.txt at the root. The older Pant_Project_Dashboard.html is no longer needed. The hidden .streamlit folder provides optional theme settings.
3. Commit the changes. For an existing Streamlit deployment, keep the same branch and app.py path. Refresh once the app rebuilds. If the old version persists, reboot the app in the Streamlit management panel.
4. For a new deployment, visit [Streamlit Community Cloud](https://share.streamlit.io/), choose Create app, select the GitHub repository and branch and set the main file to app.py. Use Python 3.12. Deploy.

Only publish sample files you intend visitors to download. The browser receives the bundled demo. Visitor uploads stay in their browser tab and disappear on refresh.

## Run locally

From this folder in a Python 3.12 virtual environment, run

```sh
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

Use a current Chrome, Edge, Firefox or Safari with gzip DecompressionStream support. Python embeds the font, dashboard code and compressed sample files in the Streamlit page. No external data service or API key is needed.

## Explore the dashboard

- **Data sources** lists the files, records, sales dates and product coverage. Select **Upload data** to use your own CSVs or restore the sample.
- **Sales & demand planning** shows pairs sold, value before returns, returns, unfilled requests, available pairs and the top product by units. The period selector applies to sales history.
- **Six-month sales forecast** compares expected sales against the same months last year. Select a family or a month to see its projected demand and production. Planned deliveries come from the arrival file. Confirm them before ordering. Select **By product** to compare families.
- **Forecast** opens the full monthly plan and fabric orders. Adjust demand or supplier delivery shortfalls and download the resulting SKU plan or fabric order. Scenarios do not change the baseline dashboard.
- **Products** ranks families by pairs sold. Select a product to see prices, historical performance and its six-month plan. Compare two products, inspect inventory, or break sales down by city, channel, colour, fit, waist, style, SKU or month.
- Historical filters affect the sales totals and product analysis. The forecast uses its own family selector across all locations, sizes and fits. The monthly buying scenario covers the whole company because incoming pairs and fabric are shared.
- Reference data under Data sources keeps the earlier fabric history and H&M counts separate from the sales and planning model.

## Monthly CSVs

Use UTF-8 CSV with a header, plain numbers and no embedded commas or line breaks. Keep each file under 25 MB. Use YYYY-MM for month and YYYY-MM-DD for date.

| File | Use |
|---|---|
| Sales.csv | Monthly sales by city, channel and SKU. Opening plus received minus sold must equal closing. Record each combination once per month and include each SKU every month. Record returns separately. |
| Products.csv | Unique SKU linked to a fabric, with family, style, colour, fit, waist, unit price in INR, net metres and cutting loss as a fraction. |
| Fabrics.csv | Unique fabric code with matching family and colour, vendor, available metres, price per metre, order minimum and roll length. |
| Assumed_arrivals.csv | The uploader accepts Planned_arrivals.csv and the original filename. Six consecutive future months, one column per SKU. Include sales for the same six months a year earlier and at least six recent months. A single gap month is allowed. |
| first_12_months.csv | Optional daily reference by fabric with sold, returns and sales-equivalent metres. |
| hm_2019_monthly.csv | Optional monthly reference for line and article counts and channel split. |

For accurate closing stock, include zero-activity rows and carry forward stock at each location. Keep the product codes consistent across files. The sample covers December 2025 to November 2026, 12 cities, 3 channels, 36 styles and 252 SKUs.

## How to check the numbers

Gross sales value is sold pairs times the listed price before returns. Fill is sold divided by requested. Sell-through uses sold divided by sold plus closing stock. Stock cover divides closing stock by average daily sales during the selected months. Unfilled requests are requested pairs minus pairs sold. Available pairs are the closing balance in the final sales month.

The six-month plan follows the project notebook. For each SKU it averages the six latest monthly daily sales rates, scales to the target month's length and rounds to whole pairs. It takes 80% of last year's matching month and 20% of that projection, then rounds again. A single year cannot validate these weights. February falls 0.35% even as total demand grows 1.10%. The optimistic and pessimistic buttons test +20% and −30% demand with receipts fixed. Ties go to the even integer. Demand and receipt scenarios apply after the baseline. The demo sets December receipts equal to sales, carrying November closing stock into January.

Production fills each SKU shortage after opening stock and planned arrivals. Fabric consumption equals new pairs times net metres divided by one minus the cutting loss fraction. Aggregate by fabric code, deduct available cloth, then meet the order minimum in whole rolls. Remaining stock and cloth carry forward. Costs include newly purchased fabric only.

| Demo check | Expected result |
|---|---:|
| Sold / requested | 447,372 / 460,750 |
| Fill rate | 97.10% |
| January–June 2027 demand | 214,449 pairs |
| Planned arrivals | 150,179 pairs |
| Make | 36,023 pairs |
| Purchase | 48,150 m |
| Estimated fabric cost | ₹1,64,94,000 |
| Purchase with a 20% arrival shortfall | 91,550 m |

## Original daily format

Use data/synthetic_sales.csv for a one-file trial. Columns are date, product, price, units and stock. Use 1–50 products with fixed unit prices, one record per product per day and nonnegative integer counts. Missing days count as zero. The daily mode uses a constant sales-rate projection with a demand slider. It has no fabric or incoming stock inputs.

Run checks with `python -m unittest discover -s tests` and `node tests/plan.cjs` (Node 18+). DM Sans is included under the SIL Open Font License in assets/OFL.txt.
