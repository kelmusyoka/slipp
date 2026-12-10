// Shared design tokens for the mobile app, mirroring the prototype palette.
export const theme = {
  bg: '#F6F5F2',
  ink: '#141413',
  muted: '#9A978F',
  line: '#EDEBE6',
  brand: '#F2641E',
  green: '#17A673',
  amber: '#B5760B',
  card: '#FFFFFF',
  field: '#FFFFFF',
  fieldBorder: '#E8E6E1',
};

export const ksh = (n: number) => 'KSh ' + Math.round(n).toLocaleString('en-KE');
