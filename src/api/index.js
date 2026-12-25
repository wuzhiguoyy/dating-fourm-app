import { request } from './http.js';

const enc = encodeURIComponent;

export const api = {
  auth: {
    sendRegisterEmailCode: body => request('/v1/auth/register/email-code', { method: 'POST', body }),
    register: body => request('/v1/auth/register', { method: 'POST', body }),
    login: body => request('/v1/auth/login', { method: 'POST', body }),
    googleLogin: body => request('/v1/auth/google', { method: 'POST', body }),
    refresh: () => request('/v1/auth/refresh', { method: 'POST', body: {}, skipRefresh: true }),
    logout: body => request('/v1/auth/logout', { method: 'POST', body: body || {} }),
    forgotPassword: body => request('/v1/auth/password/forgot', { method: 'POST', body }),
    resetPassword: body => request('/v1/auth/password/reset', { method: 'POST', body })
  },
  profile: {
    getMyProfile: () => request('/v1/me/profile'),
    updateBasicProfile: body => request('/v1/me/profile/basic', { method: 'PATCH', body }),
    updateInterests: body => request('/v1/me/profile/interests', { method: 'PUT', body }),
    completeOnboarding: body => request('/v1/me/onboarding/complete', { method: 'POST', body: body || {} })
  },
  locale: {
    getLocaleSetting: () => request('/v1/me/locale'),
    updateLocaleSetting: body => request('/v1/me/locale', { method: 'PUT', body })
  },
  dictionary: {
    listCountries: query => request('/v1/dictionaries/countries', { query }),
    listStates: (countryId, query) => request(`/v1/dictionaries/countries/${enc(countryId)}/states`, { query }),
    listCities: (countryId, query) => request(`/v1/dictionaries/countries/${enc(countryId)}/cities`, { query }),
    listInterestTags: query => request('/v1/dictionaries/interest-tags', { query }),
    async listAllCountries() {
      const all = [];
      for (let pageNo = 1; pageNo <= 10; pageNo += 1) {
        const page = await this.listCountries({ pageNo, pageSize: 50 });
        all.push(...(page.items || []));
        if (!page.hasMore) break;
      }
      return all;
    },
    async listAllStates(countryId) {
      const all = [];
      for (let pageNo = 1; pageNo <= 10; pageNo += 1) {
        const page = await this.listStates(countryId, { pageNo, pageSize: 50 });
        all.push(...(page.items || []));
        if (!page.hasMore) break;
      }
      return all;
    }
  },
  discover: {
    getDiscoverHall: () => request('/v1/discover/hall'),
    discoverUsers: body => request('/v1/discover/users/query', { method: 'POST', body })
  },
  chat: {
    listMessages: query => request('/v1/chat/messages', { query })
  },
  users: {
    getUserProfile: userId => request(`/v1/users/${enc(userId)}`)
  },
  moments: {
    listMoments: query => request('/v1/moments', { query }),
    getMomentDetail: momentId => request(`/v1/moments/${enc(momentId)}`),
    publishMoment: body => request('/v1/moments', { method: 'POST', body }),
    deleteMoment: momentId => request(`/v1/moments/${enc(momentId)}`, { method: 'DELETE' }),
    likeMoment: momentId => request(`/v1/moments/${enc(momentId)}/likes`, { method: 'POST' }),
    unlikeMoment: momentId => request(`/v1/moments/${enc(momentId)}/likes`, { method: 'DELETE' })
  },
  comments: {
    listComments: (momentId, query) => request(`/v1/moments/${enc(momentId)}/comments`, { query }),
    createComment: (momentId, body) => request(`/v1/moments/${enc(momentId)}/comments`, { method: 'POST', body })
  },
  notifications: {
    listNotifications: query => request('/v1/notifications', { query }),
    getUnreadCount: () => request('/v1/notifications/unread-count'),
    markNotificationRead: notificationId => request(`/v1/notifications/${enc(notificationId)}/read`, { method: 'POST' }),
    markAllRead: () => request('/v1/notifications/read-all', { method: 'POST' })
  },
  blocks: {
    listBlocks: query => request('/v1/blocks', { query }),
    blockUser: body => request('/v1/blocks', { method: 'POST', body }),
    unblockUser: userId => request(`/v1/blocks/${enc(userId)}`, { method: 'DELETE' })
  },
  reports: {
    submitReport: body => request('/v1/reports', { method: 'POST', body })
  },
  account: {
    getAccountSecurity: () => request('/v1/account/security'),
    listLoginDevices: query => request('/v1/account/login-devices', { query }),
    getAccountRestrictions: () => request('/v1/account/restrictions')
  },
  calls: {
    getIceConfig: () => request('/v1/calls/ice-config')
  },
  media: {
    createUploadTicket: body => request('/v1/media/upload-tickets', { method: 'POST', body }),
    confirmUpload: body => request('/v1/media/uploads/confirm', { method: 'POST', body }),
    confirmPythonUpload: body => request('/v1/media/python-uploads/confirm', { method: 'POST', body }),
    getPythonUploadToken: () => request('/v1/media/python-upload-token'),
    createMultipartUpload: body => request('/v1/media/multipart-uploads', { method: 'POST', body }),
    getMultipartUploadStatus: mediaId => request(`/v1/media/multipart-uploads/${enc(mediaId)}`),
    presignMultipartParts: (mediaId, body) => request(`/v1/media/multipart-uploads/${enc(mediaId)}/part-urls`, { method: 'POST', body }),
    completeMultipartUpload: mediaId => request(`/v1/media/multipart-uploads/${enc(mediaId)}/complete`, { method: 'POST' }),
    abortMultipartUpload: mediaId => request(`/v1/media/multipart-uploads/${enc(mediaId)}`, { method: 'DELETE' })
  }
};

export default api;
