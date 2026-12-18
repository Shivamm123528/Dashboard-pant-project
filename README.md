# The Pant Project | Streamlit dashboard

Open the app to explore the included simulated data. The default view uses the monthly planning files. No manual upload is necessary.

## Update a GitHub deployment

1. Extract the ZIP locally. Open the GitHub repository connected to Streamlit. Upload the extracted contents to the same branch and directory as the old app.py. Preserve assets/ and data/. Replace existing files with the new versions. Upload the files inside the archive, not the ZIP.
2. Check that assets/monthly.js and all seven CSVs under data/ are present, along with app.py, requirements.txt, assets/index.html, assets/DMSans_400Regular.ttf and assets/OFL.txt. The hidden .streamlit folder provides optional theme settings.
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
- **Six-month sales forecast** compares expected sales against the same months last year. Select a family or a month to see its projected demand and production. The company plan assumes the incoming quantities shown in the arrival file. Select **By product** to compare families.
- **Forecast** opens the full monthly plan and fabric orders. Adjust demand or supplier delivery shortfalls and download the resulting SKU plan. Scenarios do not change the baseline dashboard.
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
| Assumed_arrivals.csv | Six consecutive future months, one column per SKU. Include sales for the same six months a year earlier and at least three recent months. A single gap month is allowed. |
| first_12_months.csv | Optional daily reference by fabric with sold, returns and sales-equivalent metres. |
| hm_2019_monthly.csv | Optional monthly reference for line and article counts and channel split. |

For accurate closing stock, include zero-activity rows and carry forward stock at each location. Keep the product codes consistent across files. The sample covers December 2025 to November 2026, 12 cities, 3 channels, 36 styles and 252 SKUs.

## How to check the numbers

Gross sales value is sold pairs times the listed price before returns. Fill is sold divided by requested. Sell-through uses sold divided by sold plus closing stock. Stock cover divides closing stock by average daily sales during the selected months. Unfilled requests are requested pairs minus pairs sold. Available pairs are the closing balance in the final sales month.

The six-month plan follows the project notebook. For each SKU it averages the three latest monthly daily sales rates, scales to the target month's length and rounds to whole pairs. It averages that result with last year's same-month sales and rounds again. Ties go to the even integer. Demand and receipt scenarios apply after the baseline. November stock carries into January under the assumption that December receipts offset sales.

Production fills each SKU shortage after opening stock and assumed arrivals. Fabric consumption equals new pairs times net metres divided by one minus the cutting loss fraction. Aggregate by fabric code, deduct available cloth, then meet the order minimum in whole rolls. Remaining stock and cloth carry forward. Costs include newly purchased fabric only.

| Demo check | Expected result |
|---|---:|
| Sold / requested | 447,372 / 460,750 |
| Fill rate | 97.10% |
| January–June 2027 demand | 226,179 pairs |
| Assumed arrivals | 150,179 pairs |
| Make | 47,077 pairs |
| Purchase | 64,650 m |
| Estimated fabric cost | ₹2,22,47,000 |
| Purchase with a 20% arrival shortfall | 109,000 m |

## Original daily format

Use data/synthetic_sales.csv for a one-file trial. Columns are date, product, price, units and stock. Use 1–50 products with fixed unit prices, one record per product per day and nonnegative integer counts. Missing days count as zero. The daily mode uses a constant sales-rate projection with a demand slider. It has no fabric or incoming stock inputs.

Run checks with `python -m unittest discover -s tests`. DM Sans is included under the SIL Open Font License in assets/OFL.txt.
