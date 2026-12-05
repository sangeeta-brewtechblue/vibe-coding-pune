public class MessyInvoice {
    // Trap 1: Mutable static state & hardcoded magic numbers
    public static double lastTotal = 0;

    public static double calc(double price, int qty, double discPct, boolean applyGst) {
        // Trap 2: Using double for money causes floating-point drift
        double sub = price * qty;
        if (discPct > 0) {
            sub = sub - (sub * discPct / 100);
        }
        if (applyGst) {
            sub = sub + (sub * 0.18); // Hardcoded 18% GST
        }
        lastTotal = sub;
        // Trap 3: Business logic mixed with console printing
        System.out.println("Invoice Total: " + sub);
        return sub;
    }

    public static void main(String[] args) {
        // 19.99 * 3 with 10% discount + 18% GST prints: 63.688140000000004
        calc(19.99, 3, 10, true);
        // Trap 4: Negative quantity silently produces a refund instead of failing
        calc(50.0, -2, 0, true);
    }
}