// Centralized cookie names with optional prefix from env
const getPrefix = () => {
  if (typeof window === "undefined") {
    return process.env.COOKIE_PREFIX ?? process.env.NEXT_PUBLIC_COOKIE_PREFIX ?? "";
  }

  return process.env.NEXT_PUBLIC_COOKIE_PREFIX ?? "";
};

export const COOKIE_PREFIX = getPrefix();

export const COOKIE_NAMES = {
  ACCESS: `${COOKIE_PREFIX}access_token`,
  REFRESH: `${COOKIE_PREFIX}refresh_token`,
  EXPIRES: `${COOKIE_PREFIX}expires_in`,
  LICENSE_TYPE: `${COOKIE_PREFIX}license_type`,
};

export default COOKIE_NAMES;
