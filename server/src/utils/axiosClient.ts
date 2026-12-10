import axios from 'axios';
import axiosRetry from 'axios-retry';

const axiosClient = axios.create({
    timeout: 25000,
});

axiosRetry(axiosClient, {
    retries: 3,
    retryDelay: axiosRetry.exponentialDelay,
    retryCondition: (error) => {
        // Retry on network errors, 5xx server errors, or 429 rate limits
        return !!(axiosRetry.isNetworkOrIdempotentRequestError(error) || 
               (error.response && error.response.status >= 500) || 
               (error.response && error.response.status === 429));
    }
});

export default axiosClient;
