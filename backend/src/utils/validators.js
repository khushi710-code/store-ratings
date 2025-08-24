function isValidName(name) {
  return typeof name === 'string' && name.trim().length >= 20 && name.trim().length <= 60;
}
function isValidAddress(addr) {
  return addr == null || (typeof addr === 'string' && addr.length <= 400);
}
function isValidPassword(pw) {
  return typeof pw === 'string' &&
    pw.length >= 8 && pw.length <= 16 &&
    /[A-Z]/.test(pw) && /[!@#$%^&*(),.?":{}|<>]/.test(pw);
}
function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
module.exports = { isValidName, isValidAddress, isValidPassword, isValidEmail };
