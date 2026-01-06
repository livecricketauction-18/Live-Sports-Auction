const URL_PROD = "https://live-cricket-auction-backend.up.railway.app/api";
const URL_LOCAL = "http://localhost:8000/api";


export const baseURL =
    window.location.hostname === "localhost" ? URL_LOCAL : URL_PROD;
