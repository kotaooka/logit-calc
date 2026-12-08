<div align="center">

<img src="icons/icon-512.png" width="112" alt="">

<h1>Logistic Regression (logit-calc)</h1>

<p><b>A web tool that analyzes how data with two outcomes, such as pass/fail or occurred/did not occur, relate to measurements such as temperature, time, or concentration, using logistic regression.</b><br>
It shows which variables matter, how likely the event is, and what value of each variable keeps the probability at or below (or at or above) a target.</p>

<p>
<a href="https://kotaooka.github.io/logit-calc/en/"><b>Open the web app</b></a> ·
<a href="https://kotaooka.github.io/qc-workbench/en/"><b>QC Workbench</b></a> ·
<a href="#features"><b>Features</b></a> ·
<a href="#verification"><b>Verification</b></a> ·
<a href="README.md" lang="ja"><b>日本語</b></a>
</p>

<p>
<a href="https://github.com/kotaooka/logit-calc/actions/workflows/test.yml"><img src="https://img.shields.io/github/actions/workflow/status/kotaooka/logit-calc/test.yml?branch=main&style=flat&label=tests" alt="tests"></a>
<img src="https://img.shields.io/badge/PWA-offline-1d5c96?style=flat" alt="PWA offline">
<a href="LICENSE"><img src="https://img.shields.io/github/license/kotaooka/logit-calc?style=flat&color=1d5c96" alt="License"></a>
</p>

<p>
<img src="docs/screenshots/en-result.png" width="800" alt="Results for the sample data: effect of each variable, coefficients, and model fit">
</p>

</div>

- No installation needed: open it in your browser.
- **Your data and files never leave this device.** Reading files and all calculations run in your browser.
- The fonts (BIZ UDPGothic, IBM Plex Mono) are loaded from Google Fonts, so opening the page connects to Google's servers.
- Your inputs are saved in this browser and restored the next time you open it.
- Once opened, it **works offline**. You can also add it to your phone or PC as an app.

## Features

### How to use it

1. **Enter data**: one row per observation (one trial or one item), with an outcome column (two values such as pass/fail, yes/no, or 1/0) and numeric or categorical predictor columns. **Copy an Excel table with its header row and paste it into the top-left cell of the table**, or load an Excel (.xlsx) or CSV file. "Try sample data" shows how it works
2. **Set the variables**: the outcome and the predictors are detected automatically. For each column you can change the role (outcome, predictor, not used), the type (numeric, categorical), add a squared term, and choose the reference level of a categorical variable. You can also add interactions between numeric variables
3. **Read the results**: the analysis reruns whenever you change the data or settings

<p>
<img src="docs/screenshots/en-input.png" width="800" alt="Variables: role, type, squared term, and reference level of each column">
</p>

### Outputs

| Output | Contents |
|---|---|
| Effect of each variable | Likelihood ratio test χ² and p-value (largest effect first), odds ratio per 1 SD increase with its confidence interval, and direction (the event becomes more or less likely as the value increases) |
| Coefficients | Coefficient, standard error, Wald test, and odds ratio per unit with its confidence interval |
| Model fit | Likelihood ratio χ² of the model, McFadden R², deviance, AIC, AUC, Hosmer-Lemeshow test, VIF, and events per coefficient |
| Prediction and inverse prediction | The probability and its confidence interval for given conditions. For each variable, the value at which the probability reaches a target (for example 1 %), shown both as the estimate and on the **safe side (the upper confidence limit if you want to stay at or below the target, the lower limit if at or above)** |
| Classification | Confusion matrix with an adjustable threshold (sensitivity, specificity) |
| Charts | **Probability map** of two variables (probability contours and the data), probability curve of each variable (with confidence band and binned observed rates), probability by level of a categorical variable, odds ratio chart, and ROC curve |
| Saving | Excel file of the results (by variable, coefficients, model fit, data and predicted probabilities), print / PDF, and PNG of each chart |

<p>
<img src="docs/screenshots/en-map.png" width="800" alt="Probability map: contours of the probability for two variables, with the data points">
</p>

- **Separation**: when the outcome splits completely at some value (common in small tests), the maximum likelihood coefficients diverge to infinity. The tool detects this and switches to **Firth's method** (penalized likelihood). You can also use Firth's method all the time
- A **squared term** describes a relation where the event happens when a value is either too low or too high, and an **interaction** describes a relation where one variable matters only when the other is large

## Calculation definitions

The formulas and references are in the "Explanation" tab of the app (source: [docs/explanation.en.md](docs/explanation.en.md)).

## Notes on use

- Association does not mean causation. To confirm a cause, you need tests that change the conditions as planned
- Always record the outcomes where the event did not occur as well. As a guide, the less frequent outcome should have at least 10 rows per coefficient to estimate (the app shows a warning when it has fewer)
- An inverse-predicted value outside the range of the data is extrapolation (the app marks it)
- **Old .xls files cannot be read.** Save them again as .xlsx in Excel. CSV files can be UTF-8 or Shift_JIS
- Use the results as input to your own judgment

## Verification

The calculations are implemented without external libraries, and tests compare them with values computed by other methods (run by GitHub Actions on every push).

- Maximum likelihood: coefficients, standard errors, p-values, log likelihood, AIC, BIC, McFadden R², and the likelihood ratio test of the model are compared with statsmodels Logit. The likelihood ratio test of each variable is compared with the reduced models refitted in statsmodels
- Firth's method: compared with the penalized log likelihood maximized directly with scipy (coefficients and penalized likelihood ratio test). Automatic switching is checked with completely separated data
- Confidence intervals of predicted probabilities are compared with statsmodels GLM (get_prediction), and inverse prediction with scipy brentq
- AUC is compared with scikit-learn, VIF with statsmodels, and Hosmer-Lemeshow with an independent implementation in pandas
- Five datasets including categorical variables, squared terms, and interactions are checked
- English version: every Japanese string on the page and in the scripts has a translation, the generated English page is in sync with the Japanese page, no Japanese is left in the English page, and the placeholders match. `tools/check-en.js` also enters the same data and settings in the Japanese and English pages and checks that the numbers match

## For developers

File structure, tests, and publishing steps are in [docs/development.md](docs/development.md) (in Japanese).

## License

[MIT License](LICENSE)
