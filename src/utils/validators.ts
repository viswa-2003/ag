/**
 * Email validation using RFC 5322 simplified pattern
 * Handles most common email formats
 */
export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};

/**
 * Get user-friendly email error message
 */
export const getEmailErrorMessage = (email: string): string | null => {
  if (!email.trim()) {
    return null; // Empty is handled separately
  }
  
  if (!email.includes('@')) {
    return 'Email must contain @';
  }
  
  if (!isValidEmail(email)) {
    return 'Please enter a valid email address';
  }
  
  return null;
};
