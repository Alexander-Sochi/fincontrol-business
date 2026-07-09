const PUBLIC_SHELL_PATHS = ["/", "/login", "/register", "/reset-password"];

export function isPublicShellPath(pathname: string | null) {
  return Boolean(pathname && PUBLIC_SHELL_PATHS.includes(pathname));
}
