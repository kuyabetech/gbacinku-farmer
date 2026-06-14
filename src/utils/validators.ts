export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidPhoneNumber = (phone: string): boolean => {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(phone);
};

export const isValidPassword = (password: string): boolean => {
  return password.length >= 8;
};

export const validateFarmerData = (data: any) => {
  const errors: Record<string, string> = {};
  
  if (!data.fullName) errors.fullName = 'Full name is required';
  if (!data.location) errors.location = 'Location is required';
  if (!data.phoneNumber) errors.phoneNumber = 'Phone number is required';
  
  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
