# About logistic regression

This tool uses **logistic regression** to study how data with two possible outcomes, such as pass/fail, occurred/did not occur, or success/failure, relate to measurements such as temperature, time, or concentration.

## When to use it

- To find which variables affect the outcome, and by how much
- To find the conditions that bring a probability to a target, for example "what temperature keeps the probability of failure at 1 % or less"
- To map the region where the event is likely, for a combination of two variables

If the outcome can be measured as a number, ordinary regression tells you more from less data. Use logistic regression when only pass/fail is recorded, or when the outcome is binary by nature.

## Model

Let p be the probability of the event (the outcome chosen in the settings). The model assumes that its logit (log odds) is a linear function of the predictors.

```
log( p / (1 − p) ) = b0 + b1·x1 + b2·x2 + …
p = 1 / (1 + exp(−(b0 + b1·x1 + b2·x2 + …)))
```

- **Odds** p / (1 − p): the ratio of the probability that the event occurs to the probability that it does not. For p = 20 %, the odds are 0.25
- **Odds ratio** exp(b): the factor by which the odds change when x increases by 1. Above 1, the event becomes more likely
- The probability follows an S-shaped curve, so the same increase of 1 changes the probability by different amounts near 50 % and near 1 %. The odds ratio stays constant

### Odds ratio per 1 SD

One unit of "1 °C of temperature" and one unit of "1 minute of time" carry very different weight, so the tool compares the odds ratios for an increase of one standard deviation (1 SD) of each variable in the data. The likelihood ratio χ² (larger means the variable explains the outcome better) can also be used to compare effect sizes.

### Categorical variables

Material type, group, operator, and so on are expressed as odds ratios against a reference level (you can choose the reference under Variables). A variable with k levels has k − 1 coefficients.

### Squared terms and interactions

- **Squared term**: describes a relation where the probability has a minimum (or maximum) in the middle, such as failures when the temperature is either too low or too high
- **Interaction**: describes a relation where the effect of one variable depends on the value of the other, such as time mattering only at high temperature

With either one, the odds ratio is no longer constant, so read the effects from the effect curves and the probability map.

## Estimation and tests

- **Maximum likelihood**: finds the coefficients that make the observed outcomes most likely, using Newton's method
- **p-value of each variable**: a **likelihood ratio test** against the model without that variable (including its squared terms, interactions, and dummy variables). It is more accurate than the p-value in the coefficient table (Wald test)
- **p-value of the whole model**: a likelihood ratio test against the model with no predictors

### Separation and Firth's method

When the outcome splits completely at some value, for example "everything above 40 °C failed and everything at or below passed", the data are **separated**. With separation, the maximum likelihood coefficients diverge to infinity, and the standard errors and p-values lose their meaning. This happens often in tests with few samples.

**Firth's method** maximizes a penalized likelihood, the log likelihood plus 0.5 × log|information matrix|. It returns finite coefficients even with separation, and also reduces the overestimation (bias) of coefficients in small samples. "Auto" switches to Firth's method only when separation is detected. With Firth's method, p-values are from the penalized likelihood ratio test (Heinze & Schemper, 2002).

### How much data you need

As a guide, the less frequent outcome should have at least 10 rows per coefficient to estimate. If the less frequent outcome has 15 rows, one or two predictors is the limit. With fewer, coefficients tend to be overestimated and predicted probabilities become extreme.

## Checking the fit

- **AUC**: the share of pairs in which the row with the event gets a higher predicted probability than the row without it. 0.5 is guessing, 0.7 or more is fair, and 0.8 or more is high discrimination
- **Hosmer-Lemeshow test**: sorts the rows by predicted probability, splits them into about 10 groups, and compares the predicted and observed counts in each group. A small p (below 0.05) suggests that the form of the model (squared terms, interactions, missing variables) may need another look
- **McFadden R²**: 1 − log likelihood ÷ log likelihood of the null model. It is usually smaller than the R² of ordinary regression; 0.2 to 0.4 already indicates a good fit
- **VIF**: how strongly the predictors correlate with each other. Above 10, the coefficients are unstable and you cannot tell which variable has the effect
- **Orange points on the effect curves**: the observed rates after splitting the data into bins with equal counts. If they lie far from the curve, the form of the model may not fit

## Prediction and inverse prediction

Enter conditions to compute the probability and its confidence interval. Enter a "target probability" to find, for each numeric variable, the value at which the probability reaches the target with the other conditions fixed. You can choose whether you want to keep the probability **at or below the target**, as for defects, or **at or above the target**, as for success.

- **Estimate**: the value at which the predicted probability equals the target
- **Safe side**: the value at which the **upper** confidence limit of the predicted probability (when you want to stay at or below the target) or the **lower** limit (when you want to stay at or above it) equals the target. It is the range where you can say, with 95 % confidence, that the probability meets the target. Use this when you set control limits

Values outside the range of the data are extrapolation: they can be computed but are not backed by the data.

## Notes on use

- Association does not mean causation. Hidden factors can create an association, for example when data from the same period share similar conditions. To confirm a cause, you need tests that change the conditions as planned (design of experiments)
- Always record the outcomes where the event did not occur as well. The analysis cannot work with only the rows where it occurred
- If the data mix different measurement methods or judgment criteria, those differences become noise or apparent effects
