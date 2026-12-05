import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Scanner;

public class InvoiceCalculator {

    private static final BigDecimal HUNDRED = new BigDecimal("100");

    public record LineItem(String description, int quantity, BigDecimal unitPrice) {
        public BigDecimal lineTotal() {
            return unitPrice.multiply(BigDecimal.valueOf(quantity));
        }
    }

    public record InvoiceSummary(
            BigDecimal subtotal,
            BigDecimal discountAmount,
            BigDecimal taxableAmount,
            BigDecimal gstRate,
            BigDecimal gstAmount,
            BigDecimal grandTotal
    ) {}

    public static InvoiceSummary calculate(
            List<LineItem> items,
            BigDecimal discountValue,
            boolean isPercentDiscount,
            BigDecimal gstRate
    ) {
        BigDecimal subtotal = BigDecimal.ZERO;
        for (LineItem item : items) {
            if (item.quantity() > 0 && item.unitPrice().compareTo(BigDecimal.ZERO) > 0) {
                subtotal = subtotal.add(item.lineTotal());
            }
        }

        BigDecimal safeDiscount = discountValue.max(BigDecimal.ZERO);
        BigDecimal discountAmount;
        if (isPercentDiscount) {
            BigDecimal clampedPct = safeDiscount.min(HUNDRED);
            discountAmount = subtotal.multiply(clampedPct).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        } else {
            discountAmount = safeDiscount.min(subtotal).setScale(2, RoundingMode.HALF_UP);
        }

        BigDecimal taxableAmount = subtotal.subtract(discountAmount).max(BigDecimal.ZERO);
        BigDecimal safeGstRate = gstRate.max(BigDecimal.ZERO);
        BigDecimal gstAmount = taxableAmount.multiply(safeGstRate).divide(HUNDRED, 2, RoundingMode.HALF_UP);
        BigDecimal grandTotal = taxableAmount.add(gstAmount).setScale(2, RoundingMode.HALF_UP);

        return new InvoiceSummary(
                subtotal.setScale(2, RoundingMode.HALF_UP),
                discountAmount,
                taxableAmount.setScale(2, RoundingMode.HALF_UP),
                safeGstRate,
                gstAmount,
                grandTotal
        );
    }

    public static void main(String[] args) {
        try (Scanner scanner = new Scanner(System.in)) {
            List<LineItem> items = new ArrayList<>();

            System.out.print("Enter number of line items: ");
            int count = Integer.parseInt(scanner.nextLine().trim());

            for (int i = 1; i <= count; i++) {
                System.out.printf("Item %d description: ", i);
                String desc = scanner.nextLine().trim();

                System.out.printf("Item %d quantity: ", i);
                int qty = Integer.parseInt(scanner.nextLine().trim());

                System.out.printf("Item %d unit price: ", i);
                BigDecimal price = new BigDecimal(scanner.nextLine().trim());

                items.add(new LineItem(desc, qty, price));
            }

            System.out.print("Discount type (1 = Percentage, 2 = Fixed amount): ");
            boolean isPercent = scanner.nextLine().trim().equals("1");

            System.out.print("Discount value: ");
            BigDecimal discountValue = new BigDecimal(scanner.nextLine().trim());

            System.out.print("GST rate (%): ");
            BigDecimal gstRate = new BigDecimal(scanner.nextLine().trim());

            InvoiceSummary summary = calculate(items, discountValue, isPercent, gstRate);

            System.out.println("\n--- Invoice Summary ---");
            System.out.printf("Subtotal:       $%s%n", summary.subtotal());
            System.out.printf("Discount:      -$%s%n", summary.discountAmount());
            System.out.printf("Taxable Amount: $%s%n", summary.taxableAmount());
            System.out.printf("GST (%s%%):     $%s%n", summary.gstRate(), summary.gstAmount());
            System.out.printf("Grand Total:    $%s%n", summary.grandTotal());
        }
    }
}
