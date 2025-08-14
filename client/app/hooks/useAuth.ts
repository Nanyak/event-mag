import { useQuery } from "@tanstack/react-query";
export const AUTH = "auth";
export const useAuth = (opts = {}) => {
  const {data:user, ...rest} = useQuery({
    queryKey: [AUTH],
    queryFn: async () => {
      const response = await fetch("http://localhost:3001/user", {
        credentials: "include",
      });
      return response.json();
    },
    staleTime: Infinity,
    ...opts
  });

  return {user, ...rest};
};  
export default useAuth;