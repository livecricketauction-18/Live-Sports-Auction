// src/utils/imageUrl.js
export const getImageUrl = (path, baseURL) => {
  if (!path) return "/default-logo.svg";
  if (path.startsWith("http")) return path;
  if (path.startsWith("/storage")) return `${baseURL}${path}`;
  return `${baseURL}/storage/${path}`;
};
