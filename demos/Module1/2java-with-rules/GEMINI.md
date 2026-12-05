# Java Billing Guardrails

- Use `java.math.BigDecimal` with `RoundingMode.HALF_UP` (scale 2) for all monetary calculations; never use `double` or `float` for money.
- Use immutable Java `record` types for input and output data models.
- Keep `InvoiceCalculator` stateless and pure—never put `System.out.println` inside business logic.
- Validate all inputs upfront and throw `IllegalArgumentException` on negative prices, non-positive quantities, or rates outside `0..100`.