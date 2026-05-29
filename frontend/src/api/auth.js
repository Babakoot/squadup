// Helper utilisé par les modules api/* pour récupérer le token Clerk courant.
// Le token est injecté depuis l'extérieur (App ou un hook) via setTokenGetter.
let getToken = () => null;

export const setTokenGetter = (fn) => { getToken = fn; };
export const initApiAuth = setTokenGetter;
export const authHeader = async () => {
  const token = await getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};
