# The Pant Project — Product dashboard

The dashboard opens with fictional daily sales for Formals, Chinos, Denim and Cargos. The data covers 1 January 2025 through 31 December 2026. All 2,920 rows are synthetic and do not represent company results.

## Try it

1. Change **1Y** to **1M** or select a product. Hover over the chart for daily revenue.
2. Open **Compare** to see two products side by side. The bar chart always shows the whole catalogue. Scroll sideways for more products.
3. Open **Forecast** and move the demand slider to explore a six-month projection.
4. Choose **Upload CSV → Download sample CSV**. Edit a few recent sales in the file, save as CSV and select it in the upload window.
5. Choose **Upload CSV → Restore demo** to start again. A refresh also resets the session.

## Publish with GitHub and Streamlit Community Cloud

1. Extract the ZIP. Create a GitHub repository, then use **Add file → Upload files** to upload the extracted contents. Keep the folder structure. Check that **app.py**, **requirements.txt**, **assets/** and **data/** appear at the repository root. Include the hidden .streamlit folder for the optional theme. Keep your own sales files out of the repository.
2. Go to [Streamlit Community Cloud](https://share.streamlit.io/) and sign in with GitHub. Choose **Create app** and select the GitHub deployment option.
3. Choose the repository, its branch (usually main), and **app.py** as the main file path. Select Python 3.12 in Advanced settings. Click **Deploy**. No API keys or database are needed.

[Streamlit deployment guide](https://docs.streamlit.io/deploy/streamlit-community-cloud/deploy-your-app/deploy)

## Run on your computer

Use Python 3.12. From the extracted directory, run the following commands in a fresh virtual environment.

```sh
python -m pip install -r requirements.txt
python -m streamlit run app.py
```

Open the local address shown in the terminal. Use the Python launcher to run the dashboard because it embeds the CSV and font into the HTML.

## CSV format

Use UTF-8 CSV up to 10 MB with these five columns in order. Export Excel workbooks as CSV first.

```csv
date,product,price,units,stock
2026-12-30,Chinos,1890,12,90
2026-12-30,Denim,2590,8,64
2026-12-31,Chinos,1890,10,80
2026-12-31,Denim,2590,6,58
```

| Column | Meaning |
| --- | --- |
| date | ISO date YYYY-MM-DD. Use one row per product per day. |
| product | A consistent name up to 40 characters. Use 1–50 products. Avoid embedded commas and line breaks. |
| price | Selling price per pair in rupees. Use one fixed price per product, without currency symbols or thousands separators. |
| units | Pairs sold that day, a nonnegative whole number. |
| stock | Pairs remaining at the end of the day, a nonnegative whole number. The most recent record per product supplies the current stock. |

Use the same final date for each product. Include zero-sales days to distinguish an inactive period from the end of a dataset. Missing days within the file's date range count as zero sales. Include at least two products for comparison.

## Calculations and limits

- Revenue equals price times units sold. The selected range ends on the latest date in the file and is limited to available history. The controls use 7, 30, 90, 180 and 365 days. Growth compares the previous equal-length window when available with positive revenue. The yellow segment is a visual highlight of the middle of the timeline.
- Sell-through equals units sold divided by units sold plus latest stock. When both are zero, the chart displays 0%.
- Stock cover equals latest stock divided by average daily sales. The gauge caps at 365 days and uses an illustrative 30-day target. A dash means there were no sales.
- Forecast pairs equal average daily sales times the number of future days in each month times the slider multiplier. The first month starts the day after the data ends. This simple scenario assumes constant demand and ignores seasonality, lead times and supply constraints.
- The Streamlit entry point embeds the custom HTML, CSS and JavaScript in assets/index.html. Uploads are parsed inside the browser and are discarded on refresh. The bundled data/synthetic_sales.csv is shared with every visitor.
- DM Sans is bundled under the SIL Open Font License in assets/OFL.txt.

Run the included checks with `python -m unittest discover -s tests`.
