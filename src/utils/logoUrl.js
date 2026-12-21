const getApiOrigin = () => {
  const apiUrl = String(process.env.REACT_APP_API_URL || '').trim();
  if (!apiUrl) return '';
  try {
    return new URL(apiUrl).origin;
  } catch {
    return apiUrl.replace(/\/api\/?$/i, '').replace(/\/+$/, '');
  }
};

export const resolveLogoUrl = (rawUrl) => {
  const value = String(rawUrl || '').trim();
  if (!value) return '';

  if (
    value.startsWith('http://') ||
    value.startsWith('https://') ||
    value.startsWith('data:') ||
    value.startsWith('blob:')
  ) {
    return value;
  }

  const origin = getApiOrigin();
  if (!origin) return value;

  return `${origin}/${value.replace(/^\/+/, '')}`;
};
