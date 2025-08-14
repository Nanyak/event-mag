import axios from "axios"
import "dotenv/config"

const options = {
    baseURL: process.env.NEXT_PUBLIC_API_URL,
    withCredentials: true
}
const API = axios.create(options)
API.interceptors.request.use(
    (response) => response.data,
    (error) => {
        const {status, data} = error.response
        return Promise.reject({status,...data})
    }
)
export default API