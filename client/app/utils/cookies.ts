import Cookies from "universal-cookie";

const cookies = new Cookies();

export const setUserData = (userData: any) => {
  // Store only necessary user data, not tokens
  const { 
    _id,
    email,
    name,
    username,
    image,
    bio 
  } = userData;
  
  cookies.set("user_data", {
    _id,
    email,
    name,
    username,
    image,
    bio
  }, {
    path: "/",
    maxAge: 86400, // 24 hours
    sameSite: "lax",
  });
};

export const getUserData = () => {
  return cookies.get("user_data");
};

export const removeUserData = () => {
  cookies.remove("user_data", { path: "/" });
}; 