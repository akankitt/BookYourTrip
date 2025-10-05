export const formatters = {
  // Currency formatting
  currency: (amount, currency = 'INR') => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
    }).format(amount);
  },

  // Number formatting
  number: (num) => {
    return new Intl.NumberFormat('en-IN').format(num);
  },

  // Train number formatting
  trainNumber: (number) => {
    return `#${number}`;
  },

  // Station code formatting
  route: (startCode, endCode) => {
    return `${startCode} → ${endCode}`;
  },

  // Status formatting
  status: (status) => {
    return status?.charAt(0).toUpperCase() + status?.slice(1).toLowerCase();
  },
};
