/**
 * Formats a number into Indian Rupee price format
 * @param {number} amount - The amount to format
 * @param {boolean} showSymbol - Whether to show the ₹ symbol (default: true)
 * @returns {string} Formatted price string
 * 
 * Examples:
 * formatIndianPrice(1234567.89) => "₹12,34,567.89"
 * formatIndianPrice(1234567.89, false) => "12,34,567.89"
 * formatIndianPrice(1234) => "₹1,234"
 */
export const formatIndianPrice = (amount, showSymbol = true) => {
  try {
    // Convert to number if string is passed
    const number = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    // Check if it's a valid number
    if (isNaN(number)) {
      return showSymbol ? '₹0' : '0';
    }

    // Paise only when there are some, as on the product cards
    const digits = Math.abs(number % 1) < 0.005 ? 0 : 2;
    const formatter = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });

    const formattedNumber = formatter.format(number);
    return showSymbol ? `₹${formattedNumber}` : formattedNumber;
  } catch (error) {
    console.error('Error formatting price:', error);
    return showSymbol ? '₹0' : '0';
  }
};

/**
 * Formats a number into compact Indian Rupee format (K, L, Cr)
 * @param {number} amount - The amount to format
 * @param {boolean} showSymbol - Whether to show the ₹ symbol (default: true)
 * @returns {string} Formatted compact price string
 * 
 * Examples:
 * formatCompactIndianPrice(123456) => "₹1.23L"
 * formatCompactIndianPrice(12345678) => "₹1.23Cr"
 * formatCompactIndianPrice(1234) => "₹1.23K"
 */
export const formatCompactIndianPrice = (amount, showSymbol = true) => {
  try {
    const number = typeof amount === 'string' ? parseFloat(amount) : amount;
    
    if (isNaN(number)) {
      return showSymbol ? '₹0' : '0';
    }

    const absNumber = Math.abs(number);
    let result;

    if (absNumber >= 10000000) {
      result = `${(number / 10000000).toFixed(2)}Cr`;
    } else if (absNumber >= 100000) {
      result = `${(number / 100000).toFixed(2)}L`;
    } else if (absNumber >= 1000) {
      result = `${(number / 1000).toFixed(2)}K`;
    } else {
      result = number.toString();
    }

    return showSymbol ? `₹${result}` : result;
  } catch (error) {
    console.error('Error formatting compact price:', error);
    return showSymbol ? '₹0' : '0';
  }
}; 
/**
 * Shelf price: "₹1,299" for whole rupees, "₹49.50" otherwise (cards, rows, filters).
 * Returns '' for a missing price so callers can decide what to show.
 */
export const formatRupees = (amount) => {
  const n = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (n == null || !Number.isFinite(n)) return '';
  const whole = Math.abs(n % 1) < 0.005;
  return `₹${new Intl.NumberFormat('en-IN', { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: whole ? 0 : 2 }).format(n)}`;
};
