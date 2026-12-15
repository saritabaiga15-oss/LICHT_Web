import kingsChatWebSdk from 'kingschat-web-sdk';
import 'kingschat-web-sdk/dist/stylesheets/style.min.css';

/**
 * LICHT Recruitment Services - Production API Client
 * Connects React Frontend to Spring Boot REST Backend & Neon PostgreSQL
 */

export const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8080/api';

/**
 * Each role keeps its own session token so signing in or out of one portal never
 * leaks into another. Admin tokens live in sessionStorage (cleared when the tab closes).
 */
export type Role = 'candidate' | 'employer' | 'admin';

const TOKEN_KEYS: Record<Role, string> = {
  candidate: 'licht_candidate_token',
  employer: 'licht_employer_token',
  admin: 'licht_admin_token'
};

export function getToken(role: Role): string | null {
  try {
    if (role === 'admin') {
      return sessionStorage.getItem(TOKEN_KEYS[role]);
    }
    return localStorage.getItem(TOKEN_KEYS[role]) || sessionStorage.getItem(TOKEN_KEYS[role]);
  } catch {
    return null;
  }
}

export function setToken(role: Role, token: string | null, persistent = true) {
  try {
    if (role === 'admin') {
      if (token) sessionStorage.setItem(TOKEN_KEYS[role], token);
      else sessionStorage.removeItem(TOKEN_KEYS[role]);
      return;
    }
    if (token) {
      if (persistent) {
        localStorage.setItem(TOKEN_KEYS[role], token);
        sessionStorage.removeItem(TOKEN_KEYS[role]);
      } else {
        sessionStorage.setItem(TOKEN_KEYS[role], token);
        localStorage.removeItem(TOKEN_KEYS[role]);
      }
    } else {
      localStorage.removeItem(TOKEN_KEYS[role]);
      sessionStorage.removeItem(TOKEN_KEYS[role]);
    }
  } catch {
    // storage unavailable (private mode); session simply won't persist
  }
}

function authHeader(role: Role): Record<string, string> {
  const token = getToken(role);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export class ApiError extends Error {
  status: number;
  data?: any;
  constructor(message: string, status: number, data?: any) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function handleResponse(res: Response) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const errorMsg = json?.message || `Request failed with status ${res.status}`;
    throw new ApiError(errorMsg, res.status, json?.data);
  }
  return json;
}

/** Unwraps `{ success, data }` envelopes; list endpoints return bare arrays. */
function unwrap<T = any>(json: any): T {
  return json && typeof json === 'object' && 'success' in json && 'data' in json ? json.data : json;
}

async function request(role: Role | null, path: string, init: RequestInit = {}) {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> || {}) };
  if (init.body && !(init.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (role) Object.assign(headers, authHeader(role));
  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers });
  return handleResponse(res);
}

const json = (body: unknown) => JSON.stringify(body);

/** Downloads an authorised file (e.g. a CV) and hands it to the browser as a file save. */
export async function downloadFile(role: Role, path: string, fallbackName = 'document') {
  const res = await fetch(`${API_BASE_URL}${path}`, { headers: authHeader(role) });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new ApiError(body?.message || 'Could not download file.', res.status);
  }
  const disposition = res.headers.get('Content-Disposition') || '';
  const match = /filename="?([^";]+)"?/.exec(disposition);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = match?.[1] || fallbackName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// -------------------------------------------------------------
// 1. PUBLIC ENQUIRIES & FORMS
// -------------------------------------------------------------
export async function submitContactForm(data: {
  fullName: string;
  email: string;
  telephone: string;
  enquiryType: string;
  subject: string;
  message: string;
  privacyConsent: boolean;
}) {
  return request(null, '/enquiries/contact', { method: 'POST', body: json(data) });
}

export async function submitEmployerStaffingForm(data: Record<string, any>) {
  return request(null, '/enquiries/employer', { method: 'POST', body: json(data) });
}

export async function submitCandidateCvDrop(formData: FormData) {
  return request(null, '/enquiries/cv-drop', { method: 'POST', body: formData });
}

// -------------------------------------------------------------
// 2. OPPORTUNITIES & JOBS
// -------------------------------------------------------------
export async function fetchJobs(filters?: {
  sector?: string;
  type?: string;
  location?: string;
  search?: string;
}) {
  const params = new URLSearchParams();
  if (filters?.sector && filters.sector !== 'All') params.append('sector', filters.sector);
  if (filters?.type && filters.type !== 'All') params.append('type', filters.type);
  if (filters?.location) params.append('location', filters.location);
  if (filters?.search) params.append('search', filters.search);
  return request(null, `/jobs?${params.toString()}`);
}

export async function fetchJobById(id: string | number) {
  return request(null, `/jobs/${encodeURIComponent(String(id))}`);
}

export async function fetchFeaturedJobs() {
  return request(null, '/jobs/featured');
}

// -------------------------------------------------------------
// 3. CANDIDATE AUTH & PROFILE
// -------------------------------------------------------------
export async function candidateLogin(credentials: { email: string; password: string }) {
  return unwrap(await request(null, '/auth/candidate/login', { method: 'POST', body: json(credentials) }));
}

export async function candidateRegister(data: Record<string, any>) {
  return unwrap(await request(null, '/auth/candidate/register', { method: 'POST', body: json(data) }));
}

export async function fetchCandidateProfile() {
  return request('candidate', '/candidate/profile');
}

export async function updateCandidateProfile(data: Record<string, any>) {
  return unwrap(await request('candidate', '/candidate/profile', { method: 'PUT', body: json(data) }));
}

export async function uploadCandidateCv(file: File) {
  const fd = new FormData();
  fd.append('file', file);
  return unwrap(await request('candidate', '/candidate/upload-cv', { method: 'POST', body: fd }));
}

export async function downloadOwnCv(fileName?: string) {
  return downloadFile('candidate', '/candidate/cv', fileName);
}

export async function addCandidateExperience(data: Record<string, any>) {
  return unwrap(await request('candidate', '/candidate/experience', { method: 'POST', body: json(data) }));
}

export async function deleteCandidateExperience(id: string | number) {
  return unwrap(await request('candidate', `/candidate/experience/${id}`, { method: 'DELETE' }));
}

export async function addCandidateEducation(data: Record<string, any>) {
  return unwrap(await request('candidate', '/candidate/education', { method: 'POST', body: json(data) }));
}

export async function deleteCandidateEducation(id: string | number) {
  return unwrap(await request('candidate', `/candidate/education/${id}`, { method: 'DELETE' }));
}

export async function applyToJob(jobId: string | number, notes?: string) {
  return unwrap(await request('candidate', '/candidate/applications', { method: 'POST', body: json({ jobId, notes }) }));
}

export async function fetchCandidateApplications() {
  return request('candidate', '/candidate/applications');
}

export async function withdrawCandidateApplication(id: string | number) {
  return request('candidate', `/candidate/applications/${id}`, { method: 'DELETE' });
}

export async function saveJob(jobId: string | number) {
  return unwrap(await request('candidate', `/candidate/saved-jobs/${encodeURIComponent(String(jobId))}`, { method: 'POST' }));
}

export async function unsaveJob(jobId: string | number) {
  return unwrap(await request('candidate', `/candidate/saved-jobs/${encodeURIComponent(String(jobId))}`, { method: 'DELETE' }));
}

// -------------------------------------------------------------
// 4. EMPLOYER PORTAL
// -------------------------------------------------------------
export async function employerLogin(credentials: { email: string; password: string }) {
  return unwrap(await request(null, '/employer/login', { method: 'POST', body: json(credentials) }));
}

export async function employerRegister(data: Record<string, any>) {
  return unwrap(await request(null, '/employer/register', { method: 'POST', body: json(data) }));
}

/** Uploads a compliance document. `uploadToken` is the one-hour token returned at registration. */
export async function uploadEmployerDocument(file: File, docType: string, uploadToken?: string) {
  const fd = new FormData();
  fd.append('file', file);
  fd.append('docType', docType);
  const headers: Record<string, string> = uploadToken
    ? { Authorization: `Bearer ${uploadToken}` }
    : authHeader('employer');
  const res = await fetch(`${API_BASE_URL}/employer/documents`, { method: 'POST', body: fd, headers });
  return unwrap(await handleResponse(res));
}

export async function fetchEmployerDocuments() {
  return request('employer', '/employer/documents');
}

export async function downloadEmployerDocument(docId: string | number, fileName?: string) {
  return downloadFile('employer', `/employer/documents/${docId}/file`, fileName);
}

export async function fetchEmployerProfile() {
  return request('employer', '/employer/profile');
}

export async function updateEmployerProfileApi(data: Record<string, any>) {
  return unwrap(await request('employer', '/employer/profile', { method: 'PUT', body: json(data) }));
}

export async function fetchEmployerJobs() {
  return request('employer', '/employer/jobs');
}

export async function fetchEmployerApplications() {
  return request('employer', '/employer/applications');
}

export async function postNewJob(jobData: Record<string, any>) {
  return unwrap(await request('employer', '/employer/jobs', { method: 'POST', body: json(jobData) }));
}

export async function updateJobStatus(jobId: string | number, status: string) {
  return unwrap(await request('employer', `/employer/jobs/${jobId}/status`, { method: 'PATCH', body: json({ status }) }));
}

export async function fetchJobApplicants(jobId: string | number) {
  return request('employer', `/employer/jobs/${jobId}/applicants`);
}

export async function updateApplicantStatus(
  jobId: string | number,
  applicantId: string | number,
  status: string,
  interview?: { slots: string[]; mode?: 'Online' | 'Offline'; location?: string; details?: string }
) {
  const body: Record<string, unknown> = { status };
  if (interview) {
    body.interviewSlots = interview.slots;
    if (interview.mode) body.interviewMode = interview.mode;
    if (interview.location !== undefined) body.interviewLocation = interview.location;
    body.interviewDetails = interview.details || '';
  }
  return unwrap(await request('employer', `/employer/jobs/${jobId}/applicants/${applicantId}`, { method: 'PATCH', body: json(body) }));
}

export async function downloadApplicantCv(jobId: string | number, applicantId: string | number, fileName?: string) {
  return downloadFile('employer', `/employer/jobs/${jobId}/applicants/${applicantId}/cv`, fileName);
}

export async function fetchTalentPool() {
  return request('employer', '/employer/talent-pool');
}

export async function saveTalentCandidate(id: string | number) {
  return unwrap(await request('employer', `/employer/talent-pool/${id}/save`, { method: 'POST' }));
}

export async function unsaveTalentCandidate(id: string | number) {
  return unwrap(await request('employer', `/employer/talent-pool/${id}/save`, { method: 'DELETE' }));
}

export async function requestTalentInterview(id: string | number, message: string) {
  return request('employer', `/employer/talent-pool/${id}/interview`, { method: 'POST', body: json({ message }) });
}

// -------------------------------------------------------------
// 5. ADMIN PORTAL
// -------------------------------------------------------------
export async function adminLogin(credentials: { email: string; password: string }) {
  return unwrap(await request(null, '/auth/admin/login', { method: 'POST', body: json(credentials) }));
}

export async function fetchAdminEmployers(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return request('admin', `/admin/employers${qs}`);
}

export async function approveAdminEmployer(employerId: string | number) {
  return unwrap(await request('admin', `/admin/employers/${employerId}/approve`, { method: 'PATCH' }));
}

export async function rejectAdminEmployer(employerId: string | number, reason?: string) {
  return unwrap(await request('admin', `/admin/employers/${employerId}/reject`, { method: 'PATCH', body: json({ reason }) }));
}

export async function deleteAdminEmployer(employerId: string | number) {
  return request('admin', `/admin/employers/${employerId}`, { method: 'DELETE' });
}

export async function fetchAdminEmployerDocuments(employerId: string | number) {
  return request('admin', `/admin/employers/${employerId}/documents`);
}

export async function downloadAdminEmployerDocument(employerId: string | number, docId: string | number, fileName?: string) {
  return downloadFile('admin', `/admin/employers/${employerId}/documents/${docId}/file`, fileName);
}

export async function fetchAdminJobs() {
  return request('admin', '/admin/jobs');
}

export async function fetchAdminCandidates() {
  return request('admin', '/admin/candidates');
}

export async function downloadAdminCandidateCv(candidateId: string | number, fileName?: string) {
  return downloadFile('admin', `/admin/candidates/${candidateId}/cv`, fileName);
}

export async function updateCandidateCompliance(candidateId: string | number, checks: {
  dbsVerified?: boolean;
  rightToWorkVerified?: boolean;
  nmcPinVerified?: boolean;
}) {
  return unwrap(await request('admin', `/admin/candidates/${candidateId}/compliance`, { method: 'PATCH', body: json(checks) }));
}

export async function fetchAdminApplications() {
  return request('admin', '/admin/applications');
}

export async function updateAdminApplicationStatus(applicationId: string | number, status: string) {
  return unwrap(await request('admin', `/admin/applications/${applicationId}/status`, { method: 'PATCH', body: json({ status }) }));
}

export async function fetchAdminEnquiries(type?: string) {
  const qs = type ? `?type=${encodeURIComponent(type)}` : '';
  return request('admin', `/admin/enquiries${qs}`);
}

export async function downloadAdminEnquiryCv(enquiryId: string | number, fileName?: string) {
  return downloadFile('admin', `/admin/enquiries/${encodeURIComponent(String(enquiryId))}/cv`, fileName);
}

export async function fetchAdminDashboard() {
  return request('admin', '/admin/dashboard');
}

export async function updateAdminEnquiry(enquiryId: string | number, payload: { status?: string; adminNotes?: string }) {
  return unwrap(
    await request('admin', `/admin/enquiries/${encodeURIComponent(String(enquiryId))}`, {
      method: 'PATCH',
      body: json(payload)
    })
  );
}

export async function updateAdminApplicationRemarks(applicationId: string | number, adminRemarks: string) {
  return unwrap(
    await request('admin', `/admin/applications/${encodeURIComponent(String(applicationId))}/remarks`, {
      method: 'PATCH',
      body: json({ adminRemarks })
    })
  );
}

export async function createAdminJob(job: Record<string, unknown>) {
  return unwrap(await request('admin', '/admin/jobs', { method: 'POST', body: json(job) }));
}

export async function updateAdminJob(jobId: string | number, job: Record<string, unknown>) {
  return unwrap(
    await request('admin', `/admin/jobs/${encodeURIComponent(String(jobId))}`, {
      method: 'PUT',
      body: json(job)
    })
  );
}

export async function updateAdminJobStatus(jobId: string | number, status: 'Active' | 'Paused' | 'Filled') {
  return unwrap(
    await request('admin', `/admin/jobs/${encodeURIComponent(String(jobId))}/status`, {
      method: 'PATCH',
      body: json({ status })
    })
  );
}

export async function deleteAdminJob(jobId: string | number) {
  return request('admin', `/admin/jobs/${encodeURIComponent(String(jobId))}`, { method: 'DELETE' });
}


// -------------------------------------------------------------
// 6. OTP & PASSWORD RESET (info@lichtrecruitmentservices.com)
// -------------------------------------------------------------
export interface OtpResponse {
  success: boolean;
  message: string;
}

export async function candidateLogoutApi() {
  return request('candidate', '/auth/candidate/logout', { method: 'POST' });
}

export async function employerLogoutApi() {
  return request('employer', '/employer/logout', { method: 'POST' });
}

export async function adminLogoutApi() {
  return request('admin', '/auth/admin/logout', { method: 'POST' });
}

export async function sendOtpEmail(
  email: string,
  purpose: 'signup' | 'forgot-password' = 'forgot-password'
): Promise<OtpResponse> {
  return await request(null, '/auth/otp/send', {
    method: 'POST',
    body: json({ email, purpose })
  });
}

export async function verifyOtpCode(
  email: string,
  otp: string,
  purpose: 'signup' | 'forgot-password' = 'forgot-password'
): Promise<{ success: boolean; message: string }> {
  return await request(null, '/auth/otp/verify', {
    method: 'POST',
    body: json({ email, otp, purpose })
  });
}

export async function resetPasswordWithOtp(
  email: string,
  otp: string,
  newPassword: string
): Promise<{ success: boolean; message: string }> {
  return await request(null, '/auth/password/reset', {
    method: 'POST',
    body: json({ email, otp, newPassword })
  });
}

// -------------------------------------------------------------
// 7. KINGSCHAT OAUTH LOGIN INTEGRATION
// -------------------------------------------------------------
const KC_STATE_KEY = 'licht_kc_oauth_state';
export const KINGSCHAT_CLIENT_ID =
  (import.meta as any).env?.VITE_KINGSCHAT_CLIENT_ID || '3c807cd0-2ea4-46f2-968c-5f6e111a00a5';

export interface KingsChatState {
  nonce: string;
  role: 'candidate' | 'employer';
  returnTo: string;
}

function writeKingsChatStateCookie(serialized: string) {
  try {
    const isLichtDomain =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'lichtrecruitmentservices.com' ||
        window.location.hostname.endsWith('.lichtrecruitmentservices.com'));
    const domainPart = isLichtDomain ? '; domain=.lichtrecruitmentservices.com' : '';
    const securePart = typeof window !== 'undefined' && window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${KC_STATE_KEY}=${encodeURIComponent(serialized)}; path=/; max-age=900; SameSite=Lax${domainPart}${securePart}`;
  } catch {
    // cookie unavailable
  }
}

function readAndClearKingsChatStateCookie(): string | null {
  try {
    const prefix = `${KC_STATE_KEY}=`;
    const parts = document.cookie.split('; ');
    const found = parts.find((p) => p.startsWith(prefix));
    const value = found ? decodeURIComponent(found.slice(prefix.length)) : null;
    const isLichtDomain =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'lichtrecruitmentservices.com' ||
        window.location.hostname.endsWith('.lichtrecruitmentservices.com'));
    const domainPart = isLichtDomain ? '; domain=.lichtrecruitmentservices.com' : '';
    document.cookie = `${KC_STATE_KEY}=; path=/; max-age=0; SameSite=Lax${domainPart}`;
    return value;
  } catch {
    return null;
  }
}

export function startKingsChatLogin(
  role: 'candidate' | 'employer' = 'candidate',
  returnTo = role === 'employer' ? '/employer' : '/profile'
) {
  const nonce =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? `licht_kc_${crypto.randomUUID()}`
      : `licht_kc_${Math.random().toString(36).slice(2)}_${Date.now()}`;

  const statePayload = JSON.stringify({ nonce, role, returnTo, ts: Date.now() });
  try {
    sessionStorage.setItem(KC_STATE_KEY, statePayload);
  } catch {
    // storage unavailable
  }
  writeKingsChatStateCookie(statePayload);

  const authUrl = new URL('https://accounts.kingschat.online/log-in');
  authUrl.searchParams.set('clientId', KINGSCHAT_CLIENT_ID.trim());
  authUrl.searchParams.set('origin', nonce);
  window.location.assign(authUrl.toString());
}

export function consumeKingsChatState(returnedOrigin: string | null): { valid: boolean; state: KingsChatState | null } {
  try {
    let raw = sessionStorage.getItem(KC_STATE_KEY);
    sessionStorage.removeItem(KC_STATE_KEY);
    const cookieRaw = readAndClearKingsChatStateCookie();
    if (!raw) {
      raw = cookieRaw;
    }
    if (!raw) {
      return { valid: false, state: null };
    }
    const parsed = JSON.parse(raw) as KingsChatState & { ts?: number };
    const notExpired = !parsed.ts || Date.now() - parsed.ts < 15 * 60 * 1000;
    const nonceMatches = Boolean(returnedOrigin && parsed.nonce && returnedOrigin === parsed.nonce);
    return {
      valid: notExpired && nonceMatches,
      state: {
        nonce: parsed.nonce,
        role: parsed.role === 'employer' ? 'employer' : 'candidate',
        returnTo: parsed.returnTo || (parsed.role === 'employer' ? '/employer' : '/profile')
      }
    };
  } catch {
    return { valid: false, state: null };
  }
}

export const KINGSCHAT_SCOPES: string[] = (
  (import.meta as any).env?.VITE_KINGSCHAT_SCOPES || 'profile'
)
  .split(',')
  .map((s: string) => s.trim())
  .filter(Boolean);

export interface KingsChatSdkResult {
  accessToken: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  phone?: string | null;
}

export async function fetchKingsChatSdkSession(): Promise<KingsChatSdkResult> {
  const tokenResponse = await kingsChatWebSdk.login({
    scopes: KINGSCHAT_SCOPES,
    clientId: KINGSCHAT_CLIENT_ID.trim()
  });
  const accessToken = tokenResponse?.accessToken?.trim();
  if (!accessToken) {
    throw new Error('KingsChat did not return an access token.');
  }

  let kcUser: any = (tokenResponse as any).user || null;
  if (!kcUser) {
    try {
      const pRes = await fetch('https://connect.kingsch.at/api/profile', {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      if (pRes.ok) {
        const pData = await pRes.json();
        const rawProfile = pData?.profile || pData?.user || pData;
        const nestedUser =
          rawProfile?.user && typeof rawProfile.user === 'object' ? rawProfile.user : {};
        const mergedProfile = { ...rawProfile, ...nestedUser };
        let profileEmail: string | null = null;
        const emailSource = rawProfile?.email ?? nestedUser?.email;
        if (emailSource) {
          profileEmail =
            typeof emailSource === 'object'
              ? emailSource.address || emailSource.email || null
              : emailSource;
        }
        kcUser = {
          ...mergedProfile,
          email: profileEmail,
          phone_number: rawProfile?.phone_number || nestedUser?.phone_number || rawProfile?.phone || nestedUser?.phone || null
        };
      }
    } catch {
      // Backend will still verify accessToken and fetch profile server-to-server
    }
  }

  const fullName = typeof kcUser?.name === 'string' ? kcUser.name.trim() : '';
  return {
    accessToken,
    email: kcUser?.email || null,
    firstName: kcUser?.first_name || kcUser?.firstName || (fullName ? fullName.split(' ')[0] : null),
    lastName:
      kcUser?.last_name ||
      kcUser?.lastName ||
      (fullName && fullName.includes(' ') ? fullName.split(' ').slice(1).join(' ') : null),
    username: kcUser?.username || null,
    phone: kcUser?.phone_number || kcUser?.phone || null
  };
}

export async function kingsChatLoginApi(payload: {
  code?: string;
  accessToken?: string;
  token?: string;
  email?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  username?: string | null;
  phone?: string | null;
  role: 'candidate' | 'employer';
}) {
  return unwrap(
    await request(null, '/auth/kingschat/login', {
      method: 'POST',
      body: json(payload)
    })
  );
}

export async function kingsChatCompleteApi(payload: {
  setupToken: string;
  email: string;
  fullName?: string;
  phone?: string;
}) {
  return unwrap(
    await request(null, '/auth/kingschat/complete', {
      method: 'POST',
      body: json(payload)
    })
  );
}
