import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.Objects;

public final class InvoiceCalculator {

    public record LineItem(BigDecimal unitPrice, int quantity) {
        public LineItem {
            Objects.requireNonNull(unitPrice, "unitPrice is required");
            if (unitPrice.compareTo(BigDecimal.ZERO) < 0) {
                throw new IllegalArgumentException("unitPrice cannot be negative");
            }
            if (quantity <= 0) {
                throw new IllegalArgumentException("quantity must be greater than zero");
            }
        }
    }

    public record InvoiceSummary(BigDecimal subtotal, BigDecimal discount, BigDecimal tax, BigDecimal total) {}

    public InvoiceSummary calculate(LineItem item, BigDecimal discountPercent, BigDecimal gstPercent) {
        Objects.requireNonNull(item, "item is required");
        validatePercent(discountPercent, "discountPercent");
        validatePercent(gstPercent, "gstPercent");

        BigDecimal subtotal = item.unitPrice()
                .multiply(BigDecimal.valueOf(item.quantity()))
                .setScale(2, RoundingMode.HALF_UP);

        BigDecimal discount = subtotal
                .multiply(discountPercent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        BigDecimal taxable = subtotal.subtract(discount);
        BigDecimal tax = taxable
                .multiply(gstPercent)
                .divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

        BigDecimal total = taxable.add(tax).setScale(2, RoundingMode.HALF_UP);
        return new InvoiceSummary(subtotal, discount, tax, total);
    }

    private void validatePercent(BigDecimal rate, String fieldName) {
        Objects.requireNonNull(rate, fieldName + " is required");
        if (rate.compareTo(BigDecimal.ZERO) < 0 || rate.compareTo(BigDecimal.valueOf(100)) > 0) {
            throw new IllegalArgumentException(fieldName + " must be between 0 and 100");
        }
    }

    public static void main(String[] args) {
        var calculator = new InvoiceCalculator();
        var item = new LineItem(new BigDecimal("19.99"), 3);
        var summary = calculator.calculate(item, new BigDecimal("10"), new BigDecimal("18"));
        System.out.println(summary); // Exact: subtotal=59.97, discount=6.00, tax=9.71, total=63.68
    }
}