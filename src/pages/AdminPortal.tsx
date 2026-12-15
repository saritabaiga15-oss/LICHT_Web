import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  FileText,
  Users,
  Briefcase,
  AlertTriangle,
  LogOut,
  ChevronDown,
  ChevronUp,
  Download,
  Search,
  Filter,
  Home,
  GraduationCap,
  Award,
  Phone,
  MapPin,
  Calendar,
  Sparkles,
  UserCheck,
  Check,
  ArrowRight,
  LayoutDashboard,
  Plus,
  Edit3,
  Trash2,
  MessageSquare
} from 'lucide-react';
import { mapEmployer, mapDocument } from '../context/EmployerContext';
import { EmployerAccount, EmployerJobListing } from '../types/employer';
import {
  ApiError,
  getToken,
  setToken,
  adminLogin,
  adminLogoutApi,
  fetchAdminCandidates,
  fetchAdminEmployers,
  fetchAdminEmployerDocuments,
  downloadAdminEmployerDocument,
  fetchAdminJobs,
  fetchAdminApplications,
  updateAdminApplicationStatus,
  updateAdminApplicationRemarks,
  updateAdminEnquiry,
  createAdminJob,
  updateAdminJob,
  updateAdminJobStatus,
  deleteAdminJob,
  updateCandidateCompliance,
  approveAdminEmployer,
  rejectAdminEmployer,
  deleteAdminEmployer,
  downloadAdminCandidateCv,
  fetchAdminEnquiries,
  downloadAdminEnquiryCv
} from '../services/api';
import './AdminPortal.css';

// Admin portal types

type AdminSection = 'dashboard' | 'jobseekers' | 'employers' | 'jobs' | 'contacts';
type EmployerView = 'employer_enquiries' | 'pending' | 'verified' | 'rejected' | 'all';
type JobSeekerView = 'candidates' | 'applications' | 'compliance';

interface AdminCandidate {
  id: string;
  name: string;
  avatarInitials: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  postcode: string;
  sector: string;
  experienceLevel: string;
  education: {
    qualification: string;
    fieldOfStudy: string;
    institution: string;
    graduationYear: string;
  }[];
  skills: string[];
  certifications: string[];
  dbsStatus: string;
  dbsVerified: boolean;
  rightToWorkVerified: boolean;
  nmcPinVerified?: boolean;
  availability: string;
  hasCv: boolean;
  cvFileName: string;
  cvFileSize: string;
  registrationDate: string;
}

interface AdminApplication {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  jobId: string;
  jobTitle: string;
  employerName: string;
  sector: string;
  location: string;
  appliedDate: string;
  status:
    | 'New'
    | 'Under Review'
    | 'Shortlisted'
    | 'Interview'
    | 'Selected'
    | 'Rejected'
    | 'Application Received'
    | 'Interview Scheduled'
    | 'Offer Extended'
    | 'Placed'
    | 'Declined';
  cvFileName: string;
  candidateNote?: string;
  adminRemarks?: string;
  interviewSlots?: string;
  interviewMode?: string;
  interviewLocation?: string;
  interviewDetails?: string;
}

interface AdminJobRecord extends EmployerJobListing {
  code?: string;
  companyName?: string;
  type?: string;
  shift?: string;
  workingPattern?: string;
  summary?: string;
  roleMeaning?: string;
  whatRoleInvolves?: string[];
  whatYouBring?: string[];
  beforeYouApply?: string;
}

const str = (v: unknown) => (v === null || v === undefined ? '' : String(v));
const fmtDate = (iso: string) => {
  if (!iso) return '';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

const mapAdminCandidate = (c: any): AdminCandidate => {
  const name = str(c.fullName) || 'Candidate';
  return {
    id: str(c.id),
    name,
    avatarInitials: name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase(),
    headline: str(c.headline),
    email: str(c.email),
    phone: str(c.phone),
    location: str(c.location),
    postcode: str(c.postcode),
    sector: str(c.targetSector),
    experienceLevel: str(c.experienceLevel),
    education: (Array.isArray(c.education) ? c.education : []).map((e: any) => ({
      qualification: str(e.qualification),
      fieldOfStudy: str(e.fieldOfStudy),
      institution: str(e.institution),
      graduationYear: str(e.graduationYear)
    })),
    skills: Array.isArray(c.skills) ? c.skills : [],
    certifications: Array.isArray(c.certifications) ? c.certifications : [],
    dbsStatus: str(c.dbsStatus) || 'Not provided',
    dbsVerified: Boolean(c.dbsVerified),
    rightToWorkVerified: Boolean(c.rightToWorkVerified),
    nmcPinVerified: Boolean(c.nmcPinVerified),
    availability: str(c.availability),
    hasCv: Boolean(c.savedCvFileName),
    cvFileName: str(c.savedCvFileName) || 'No CV uploaded',
    cvFileSize: str(c.savedCvFileSize),
    registrationDate: fmtDate(str(c.createdAt))
  };
};

const mapAdminApplication = (a: any): AdminApplication => ({
  id: str(a.id),
  candidateId: str(a.candidateId),
  candidateName: str(a.candidateName),
  candidateEmail: str(a.candidateEmail),
  jobId: str(a.jobId),
  jobTitle: str(a.jobTitle),
  employerName: str(a.companyName),
  sector: str(a.sector),
  location: str(a.location),
  appliedDate: fmtDate(str(a.appliedDate)),
  status: (str(a.status) || 'New') as AdminApplication['status'],
  cvFileName: str(a.cvUsed),
  candidateNote: str(a.notes) || undefined,
  adminRemarks: str(a.adminRemarks),
  interviewSlots: str(a.interviewSlots) || undefined,
  interviewMode: str(a.interviewMode) || undefined,
  interviewLocation: str(a.interviewLocation) || undefined,
  interviewDetails: str(a.interviewDetails) || undefined
});

interface JobFormState {
  id?: string;
  title: string;
  sector: string;
  companyName: string;
  location: string;
  contract: string;
  workingPattern: string;
  pay: string;
  summary: string;
  roleMeaning: string;
  whatRoleInvolvesText: string;
  whatYouBringText: string;
  beforeYouApply: string;
  status: 'Active' | 'Paused' | 'Filled';
  urgentCover: boolean;
}

const emptyJobForm: JobFormState = {
  title: '',
  sector: 'Care homes',
  companyName: 'LICHT Recruitment Partner',
  location: '',
  contract: 'Permanent',
  workingPattern: 'Full-time',
  pay: '',
  summary: '',
  roleMeaning: '',
  whatRoleInvolvesText: '',
  whatYouBringText: '',
  beforeYouApply: '',
  status: 'Active',
  urgentCover: false
};

export const AdminPortal: React.FC = () => {
  // Admin auth state (token is kept in sessionStorage, so a refresh keeps the session)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => Boolean(getToken('admin')));
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Top-level navigation section
  const [activeSection, setActiveSection] = useState<AdminSection>('dashboard');

  // Sub navigation for Employers
  const [employerView, setEmployerView] = useState<EmployerView>('employer_enquiries');
  // Sub navigation for Job Seekers
  const [jobSeekerView, setJobSeekerView] = useState<JobSeekerView>('applications');

  // Live data from the backend
  const [allEmployers, setAllEmployers] = useState<EmployerAccount[]>([]);
  const [candidates, setCandidates] = useState<AdminCandidate[]>([]);
  const [applications, setApplications] = useState<AdminApplication[]>([]);
  const [jobListings, setJobListings] = useState<AdminJobRecord[]>([]);
  const [enquiries, setEnquiries] = useState<any[]>([]);
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState<string>('ALL');
  const [contactSearch, setContactSearch] = useState('');
  const [jobStatusFilter, setJobStatusFilter] = useState<string>('ALL');
  const [showJobModal, setShowJobModal] = useState(false);
  const [jobForm, setJobForm] = useState<JobFormState>(emptyJobForm);
  const [isSavingJob, setIsSavingJob] = useState(false);
  const [remarksModalApp, setRemarksModalApp] = useState<AdminApplication | null>(null);
  const [remarksDraft, setRemarksDraft] = useState('');
  const [enquiryNotesTarget, setEnquiryNotesTarget] = useState<any | null>(null);
  const [enquiryNotesDraft, setEnquiryNotesDraft] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleAdminLogout = () => {
    adminLogoutApi().catch(() => {});
    setToken('admin', null);
    setIsAdminLoggedIn(false);
  };

  const handleApiError = (err: unknown, fallback: string) => {
    if (err instanceof ApiError && err.status === 401) {
      handleAdminLogout();
      setLoginError('Your admin session has expired. Please sign in again.');
      return;
    }
    setLoadError(err instanceof Error && err.message ? err.message : fallback);
  };

  const loadAdminData = async () => {
    setLoadError(null);
    try {
      const [emps, cands, apps, jobs, enqs] = await Promise.all([
        fetchAdminEmployers(),
        fetchAdminCandidates(),
        fetchAdminApplications(),
        fetchAdminJobs(),
        fetchAdminEnquiries().catch(() => [])
      ]);
      setEnquiries(Array.isArray(enqs) ? enqs : []);
      const empList: any[] = Array.isArray(emps) ? emps : [];
      const docs = await Promise.all(empList.map(e => fetchAdminEmployerDocuments(e.id).catch(() => [])));
      setAllEmployers(empList.map((e, i) =>
        mapEmployer(e, (Array.isArray(docs[i]) ? docs[i] : []).map((d: any) => mapDocument(d, Boolean(e.documentsVerified))))
      ).sort((a, b) => Number(b.id) - Number(a.id)));
      setCandidates((Array.isArray(cands) ? cands : []).map(mapAdminCandidate));
      const appList = (Array.isArray(apps) ? apps : []).map(mapAdminApplication);
      setApplications(appList);
      setJobListings((Array.isArray(jobs) ? jobs : []).map((j: any) => ({
        id: str(j.id),
        code: str(j.code),
        title: str(j.title),
        sector: str(j.sector),
        companyName: str(j.companyName),
        location: str(j.location),
        contractType: str(j.contract) || str(j.type),
        type: str(j.type),
        shift: str(j.shift),
        workingPattern: str(j.workingPattern),
        payRate: str(j.pay),
        summary: str(j.summary),
        roleMeaning: str(j.roleMeaning),
        whatRoleInvolves: Array.isArray(j.whatRoleInvolves) ? j.whatRoleInvolves : [],
        whatYouBring: Array.isArray(j.whatYouBring) ? j.whatYouBring : [],
        beforeYouApply: str(j.beforeYouApply),
        postedDate: fmtDate(str(j.postedDate)),
        status: (str(j.status) || 'Active') as EmployerJobListing['status'],
        urgentCover: Boolean(j.urgentCover),
        applicants: appList.filter(a => a.jobId === str(j.id)) as any
      })));
    } catch (err) {
      handleApiError(err, 'Could not load admin data.');
    }
  };

  useEffect(() => {
    if (isAdminLoggedIn) loadAdminData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdminLoggedIn]);

  // Employer state
  const [expandedEmployerId, setExpandedEmployerId] = useState<string | null>(null);
  const [employerSearch, setEmployerSearch] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [actionFeedback, setActionFeedback] = useState<{ id: string; type: 'approved' | 'rejected' } | null>(null);

  // Job Seeker filters & state
  const [candidateSearch, setCandidateSearch] = useState('');
  const [candidateExpFilter, setCandidateExpFilter] = useState<string>('All');
  const [candidateSectorFilter, setCandidateSectorFilter] = useState<string>('All');
  const [candidateComplianceFilter, setCandidateComplianceFilter] = useState<string>('All');
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null);

  // Application search & filter
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState<string>('All');

  // Login handler
  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    const cleanEmail = adminEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !adminPassword) {
      setLoginError('Please enter a valid administrator email and password.');
      return;
    }

    setIsLoggingIn(true);

    try {
      const data = await adminLogin({ email: cleanEmail, password: adminPassword });
      setToken('admin', data.token);
      setAdminPassword('');
      setIsAdminLoggedIn(true);
    } catch (err: any) {
      setLoginError(err?.message || 'Authentication failed. Please verify administrator credentials.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const replaceEmployer = (saved: any, prev: EmployerAccount) =>
    setAllEmployers(list => list.map(e => (e.id === prev.id
      ? mapEmployer(saved, (prev.uploadedDocuments || []).map(d => ({ ...d, verified: Boolean(saved.documentsVerified) })))
      : e)));

  // Employer actions (the list only changes once the backend confirms)
  const handleApprove = async (emp: EmployerAccount) => {
    try {
      replaceEmployer(await approveAdminEmployer(emp.id), emp);
      setActionFeedback({ id: emp.id, type: 'approved' });
      setRejectingId(null);
      setExpandedEmployerId(null);
      setTimeout(() => setActionFeedback(null), 3500);
    } catch (err) {
      handleApiError(err, 'Could not approve this employer.');
    }
  };

  const handleReject = async (emp: EmployerAccount) => {
    try {
      replaceEmployer(await rejectAdminEmployer(emp.id, rejectReason || undefined), emp);
      setActionFeedback({ id: emp.id, type: 'rejected' });
      setRejectingId(null);
      setRejectReason('');
      setExpandedEmployerId(null);
      setTimeout(() => setActionFeedback(null), 3500);
    } catch (err) {
      handleApiError(err, 'Could not decline this employer.');
    }
  };

  const handleDeleteEmployer = async (emp: EmployerAccount) => {
    try {
      await deleteAdminEmployer(emp.id);
      setAllEmployers(list => list.filter(e => e.id !== emp.id));
    } catch (err) {
      handleApiError(err, 'Could not delete this employer.');
    }
  };

  const handleDownloadDocument = (emp: EmployerAccount, docId: string, name: string) =>
    downloadAdminEmployerDocument(emp.id, docId, name).catch(err => handleApiError(err, 'Could not download the document.'));

  const handleDownloadCandidateCv = (cand: AdminCandidate) =>
    downloadAdminCandidateCv(cand.id, cand.cvFileName).catch(err => handleApiError(err, 'Could not download the CV.'));

  // Candidate verification actions: compute the new value first, then persist it
  const setCompliance = async (cand: AdminCandidate, field: 'dbsVerified' | 'rightToWorkVerified' | 'nmcPinVerified') => {
    const next = !cand[field];
    try {
      const saved = await updateCandidateCompliance(cand.id, { [field]: next });
      const mapped = mapAdminCandidate(saved);
      setCandidates(prev => prev.map(c => (c.id === cand.id ? mapped : c)));
    } catch (err) {
      handleApiError(err, 'Could not update compliance status.');
    }
  };

  const toggleDBSVerify = (candId: string) => {
    const cand = candidates.find(c => c.id === candId);
    if (cand) setCompliance(cand, 'dbsVerified');
  };

  const toggleRightToWorkVerify = (candId: string) => {
    const cand = candidates.find(c => c.id === candId);
    if (cand) setCompliance(cand, 'rightToWorkVerified');
  };

  const flashNotice = (msg: string) => {
    setStatusNotice(msg);
    setTimeout(() => setStatusNotice(null), 4000);
  };

  // Application status update
  const handleApplicationStatusChange = async (appId: string, newStatus: AdminApplication['status']) => {
    try {
      const updated = await updateAdminApplicationStatus(appId, newStatus);
      setApplications(prev => prev.map(a => (a.id === appId ? mapAdminApplication(updated) : a)));
      flashNotice(`Application status updated to ${newStatus}.`);
    } catch (err) {
      handleApiError(err, 'Could not update the application status.');
    }
  };

  const handleSaveApplicationRemarks = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remarksModalApp) return;
    try {
      const updated = await updateAdminApplicationRemarks(remarksModalApp.id, remarksDraft);
      setApplications(prev => prev.map(a => (a.id === remarksModalApp.id ? mapAdminApplication(updated) : a)));
      setRemarksModalApp(null);
      flashNotice('Internal remarks saved.');
    } catch (err) {
      handleApiError(err, 'Could not save internal remarks.');
    }
  };

  const handleEnquiryStatusChange = async (enqId: string | number, nextStatus: string) => {
    try {
      const saved = await updateAdminEnquiry(enqId, { status: nextStatus });
      setEnquiries(prev => prev.map(enq => (String(enq.id) === String(enqId) ? { ...enq, ...saved } : enq)));
      flashNotice(`Enquiry marked as ${nextStatus}.`);
    } catch (err) {
      handleApiError(err, 'Could not update enquiry status.');
    }
  };

  const handleSaveEnquiryNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryNotesTarget) return;
    try {
      const saved = await updateAdminEnquiry(enquiryNotesTarget.id, { adminNotes: enquiryNotesDraft });
      setEnquiries(prev => prev.map(enq => (String(enq.id) === String(enquiryNotesTarget.id) ? { ...enq, ...saved } : enq)));
      setEnquiryNotesTarget(null);
      flashNotice('Internal notes saved.');
    } catch (err) {
      handleApiError(err, 'Could not save internal notes.');
    }
  };

  const openCreateJobModal = () => {
    setJobForm(emptyJobForm);
    setShowJobModal(true);
  };

  const openEditJobModal = (job: AdminJobRecord) => {
    setJobForm({
      id: job.id,
      title: job.title,
      sector: job.sector || 'Care homes',
      companyName: job.companyName || 'LICHT Recruitment Partner',
      location: job.location,
      contract: job.contractType || job.type || 'Permanent',
      workingPattern: job.workingPattern || job.shift || 'Full-time',
      pay: job.payRate || '',
      summary: job.summary || '',
      roleMeaning: job.roleMeaning || '',
      whatRoleInvolvesText: (job.whatRoleInvolves || []).join('\n'),
      whatYouBringText: (job.whatYouBring || []).join('\n'),
      beforeYouApply: job.beforeYouApply || '',
      status: job.status || 'Active',
      urgentCover: Boolean(job.urgentCover)
    });
    setShowJobModal(true);
  };

  const handleSaveJobModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.title.trim() || !jobForm.location.trim()) {
      setLoadError('Job title and location are required.');
      return;
    }
    setIsSavingJob(true);
    try {
      const payload = {
        title: jobForm.title.trim(),
        sector: jobForm.sector,
        companyName: jobForm.companyName.trim() || 'LICHT Recruitment Partner',
        location: jobForm.location.trim(),
        contract: jobForm.contract,
        type: jobForm.contract,
        workingPattern: jobForm.workingPattern.trim() || 'Full-time',
        shift: jobForm.workingPattern.trim() || 'Full-time',
        pay: jobForm.pay.trim() || 'Competitive',
        summary: jobForm.summary.trim(),
        roleMeaning: jobForm.roleMeaning.trim(),
        whatRoleInvolves: jobForm.whatRoleInvolvesText.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
        whatYouBring: jobForm.whatYouBringText.split(/\r?\n/).map(s => s.trim()).filter(Boolean),
        beforeYouApply: jobForm.beforeYouApply.trim(),
        status: jobForm.status,
        urgentCover: jobForm.urgentCover
      };
      if (jobForm.id) {
        await updateAdminJob(jobForm.id, payload);
        flashNotice('Job vacancy updated.');
      } else {
        await createAdminJob(payload);
        flashNotice('New job vacancy created.');
      }
      setShowJobModal(false);
      await loadAdminData();
    } catch (err) {
      handleApiError(err, 'Could not save job vacancy.');
    } finally {
      setIsSavingJob(false);
    }
  };

  const handleToggleJobPublish = async (job: AdminJobRecord) => {
    const nextStatus = job.status === 'Active' ? 'Paused' : 'Active';
    try {
      await updateAdminJobStatus(job.id, nextStatus);
      setJobListings(prev => prev.map(j => (j.id === job.id ? { ...j, status: nextStatus } : j)));
      flashNotice(nextStatus === 'Active' ? 'Job published to public board.' : 'Job unpublished (Paused).');
    } catch (err) {
      handleApiError(err, 'Could not update job visibility.');
    }
  };

  const handleDeleteJob = async (job: AdminJobRecord) => {
    if (!window.confirm(`Delete "${job.title}" permanently?`)) return;
    try {
      await deleteAdminJob(job.id);
      setJobListings(prev => prev.filter(j => j.id !== job.id));
      flashNotice('Job vacancy deleted.');
    } catch (err) {
      handleApiError(err, 'Could not delete job vacancy.');
    }
  };

  // Filtered Employers
  const filteredEmployers = allEmployers.filter(emp => {
    const q = employerSearch.toLowerCase();
    const matchSearch =
      !q ||
      emp.organisationName.toLowerCase().includes(q) ||
      emp.contactName.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      emp.facilityType.toLowerCase().includes(q) ||
      emp.location.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (employerView === 'pending') return emp.verificationStatus === 'Pending';
    if (employerView === 'verified') return emp.verificationStatus === 'Verified';
    if (employerView === 'rejected') return emp.verificationStatus === 'Rejected';
    return true;
  });

  // Filtered Candidates
  const filteredCandidates = candidates.filter(cand => {
    const q = candidateSearch.toLowerCase();
    const matchSearch =
      !q ||
      cand.name.toLowerCase().includes(q) ||
      cand.headline.toLowerCase().includes(q) ||
      cand.email.toLowerCase().includes(q) ||
      cand.location.toLowerCase().includes(q) ||
      cand.skills.some(s => s.toLowerCase().includes(q));

    if (!matchSearch) return false;

    if (candidateExpFilter !== 'All') {
      if (candidateExpFilter === 'Student' && cand.experienceLevel !== 'Student') return false;
      if (candidateExpFilter === 'Fresher' && cand.experienceLevel !== 'Fresher / Entry level') return false;
      if (candidateExpFilter === '1+' && cand.experienceLevel !== '1+ years of experience') return false;
      if (candidateExpFilter === '3+' && cand.experienceLevel !== '3+ years of experience') return false;
      if (candidateExpFilter === '5+' && cand.experienceLevel !== '5+ years of experience') return false;
      if (candidateExpFilter === '10+' && cand.experienceLevel !== '10+ years of experience') return false;
    }

    if (candidateSectorFilter !== 'All' && cand.sector !== candidateSectorFilter) {
      return false;
    }

    if (candidateComplianceFilter === 'Verified DBS' && !cand.dbsVerified) return false;
    if (candidateComplianceFilter === 'Verified Right to Work' && !cand.rightToWorkVerified) return false;

    if (jobSeekerView === 'compliance' && cand.dbsVerified && cand.rightToWorkVerified) {
      return false;
    }

    return true;
  });

  // Filtered Applications
  const filteredApplications = applications.filter(app => {
    const q = appSearch.toLowerCase();
    const matchSearch =
      !q ||
      app.candidateName.toLowerCase().includes(q) ||
      app.jobTitle.toLowerCase().includes(q) ||
      app.employerName.toLowerCase().includes(q);

    if (!matchSearch) return false;

    if (appStatusFilter !== 'All' && app.status !== appStatusFilter) {
      return false;
    }

    return true;
  });

  const filteredJobs = jobListings.filter(job => {
    const q = employerSearch.toLowerCase();
    const matchSearch = !q || job.title.toLowerCase().includes(q) || job.sector.toLowerCase().includes(q) || job.location.toLowerCase().includes(q);
    if (!matchSearch) return false;
    if (jobStatusFilter !== 'ALL' && job.status !== jobStatusFilter) return false;
    return true;
  });

  const employerEnquiries = enquiries.filter(e => e.type === 'EMPLOYER_STAFFING');
  const contactEnquiries = enquiries.filter(e => e.type === 'CONTACT');
  const interviewNotifications = enquiries.filter(e => e.type === 'INTERVIEW_SCHEDULED');
  const filteredEmployerEnquiries = employerEnquiries.filter(enq => {
    const enqStatus = enq.status || 'New';
    if (enquiryStatusFilter !== 'ALL' && enqStatus !== enquiryStatusFilter) return false;
    const q = employerSearch.trim().toLowerCase();
    if (!q) return true;
    return [enq.organisationName, enq.fullName, enq.email, enq.jobTitle, enq.workLocation, enq.referenceCode]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q));
  });
  const filteredContactEnquiries = contactEnquiries.filter(enq => {
    const enqStatus = enq.status || 'New';
    if (enquiryStatusFilter !== 'ALL' && enqStatus !== enquiryStatusFilter) return false;
    const q = contactSearch.trim().toLowerCase();
    if (!q) return true;
    return [enq.fullName, enq.email, enq.subject, enq.message, enq.referenceCode, enq.enquiryType]
      .filter(Boolean)
      .some(v => String(v).toLowerCase().includes(q));
  });

  // Counts
  const pendingEmployerCount = allEmployers.filter(e => e.verificationStatus === 'Pending').length;
  const verifiedEmployerCount = allEmployers.filter(e => e.verificationStatus === 'Verified').length;
  const totalEmployerDocuments = allEmployers.reduce((acc, e) => acc + (e.uploadedDocuments?.length || 0), 0);

  const totalCandidatesCount = candidates.length;
  const totalVerifiedCandidates = candidates.filter(c => c.dbsVerified && c.rightToWorkVerified).length;
  const pendingApplicationsCount = applications.filter(
    a => !['Selected', 'Placed', 'Rejected', 'Declined'].includes(a.status)
  ).length;
  const activeJobsCount = jobListings.filter(j => j.status === 'Active').length;
  const recentEnquiries = enquiries.slice(0, 8);

  // ──────────────────────────────────────────
  // LOGIN SCREEN
  // ──────────────────────────────────────────
  if (!isAdminLoggedIn) {
    return (
      <div className="admin-login-page">
        <div className="admin-login-card">
          <div className="admin-login-logo">
            <ShieldCheck size={32} />
          </div>
          <h1 className="admin-login-title">LICHT Admin Command Portal</h1>
          <p className="admin-login-sub">
            Internal Operations & Compliance Management System
          </p>

          {loginError && (
            <div className="admin-login-error" role="alert">
              <AlertTriangle size={16} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="admin-login-form" noValidate>
            <div className="admin-field">
              <label htmlFor="admin-email" className="admin-label">Admin Email</label>
              <div className="admin-input-wrap">
                <Mail size={17} className="admin-field-icon" />
                <input
                  id="admin-email"
                  type="email"
                  className="admin-input"
                  placeholder="admin@lichtrecruitmentservices.com"
                  value={adminEmail}
                  onChange={e => setAdminEmail(e.target.value)}
                  required
                  autoComplete="username"
                />
              </div>
            </div>

            <div className="admin-field">
              <label htmlFor="admin-password" className="admin-label">Admin Security Password</label>
              <div className="admin-input-wrap">
                <Lock size={17} className="admin-field-icon" />
                <input
                  id="admin-password"
                  type={showAdminPass ? 'text' : 'password'}
                  className="admin-input"
                  placeholder="••••••••••••"
                  value={adminPassword}
                  onChange={e => setAdminPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="admin-eye-btn"
                  onClick={() => setShowAdminPass(!showAdminPass)}
                  aria-label={showAdminPass ? 'Hide password' : 'Show password'}
                >
                  {showAdminPass ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="admin-login-btn"
              disabled={isLoggingIn}
            >
              {isLoggingIn ? 'Verifying Credentials...' : 'Authenticate & Enter Admin Portal'}
            </button>
          </form>

          <div className="admin-back-link">
            <Link to="/"><Home size={14} /> Return to Public Portal</Link>
          </div>
        </div>
      </div>
    );
  }

  // ──────────────────────────────────────────
  // MAIN ADMIN DASHBOARD
  // ──────────────────────────────────────────
  return (
    <div className="admin-portal">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar-brand">
          <div className="admin-brand-icon">
            <ShieldCheck size={22} />
          </div>
          <div className="admin-brand-text">
            <strong>LICHT Admin</strong>
            <span>Operations Console</span>
          </div>
        </div>

        {/* PRIMARY SECTION SWITCHER */}
        <nav className="admin-nav mobile-tab-scroller">
          <div className="admin-nav-group-title">Operations</div>
          <button
            type="button"
            className={`admin-nav-item ${activeSection === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveSection('dashboard')}
          >
            <LayoutDashboard size={16} />
            <span>Dashboard Overview</span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeSection === 'jobseekers' ? 'active' : ''}`}
            onClick={() => setActiveSection('jobseekers')}
          >
            <Users size={16} />
            <span>Find a Job · Job Seekers</span>
            <span className="admin-nav-badge">{totalCandidatesCount}</span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeSection === 'employers' ? 'active' : ''}`}
            onClick={() => setActiveSection('employers')}
          >
            <Building2 size={16} />
            <span>Find an Employee · Employers</span>
            {(employerEnquiries.length + pendingEmployerCount) > 0 && (
              <span className="admin-nav-badge alert">{employerEnquiries.length + pendingEmployerCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeSection === 'jobs' ? 'active' : ''}`}
            onClick={() => setActiveSection('jobs')}
          >
            <Briefcase size={16} />
            <span>Job Management</span>
            <span className="admin-nav-badge">{jobListings.length}</span>
          </button>
          <button
            type="button"
            className={`admin-nav-item ${activeSection === 'contacts' ? 'active' : ''}`}
            onClick={() => setActiveSection('contacts')}
          >
            <Mail size={16} />
            <span>Contact Enquiries</span>
            <span className="admin-nav-badge">{contactEnquiries.length}</span>
          </button>

          {activeSection === 'jobseekers' && (
            <>
              <div className="admin-nav-group-title" style={{ marginTop: '14px' }}>Job Seeker Views</div>
              <button
                type="button"
                className={`admin-nav-item ${jobSeekerView === 'applications' ? 'active' : ''}`}
                onClick={() => setJobSeekerView('applications')}
              >
                <FileText size={16} />
                <span>Applications ({applications.length})</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${jobSeekerView === 'candidates' ? 'active' : ''}`}
                onClick={() => setJobSeekerView('candidates')}
              >
                <Users size={16} />
                <span>Job Seeker Directory</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${jobSeekerView === 'compliance' ? 'active' : ''}`}
                onClick={() => setJobSeekerView('compliance')}
              >
                <Award size={16} />
                <span>Compliance Vetting</span>
              </button>
            </>
          )}

          {activeSection === 'employers' && (
            <>
              <div className="admin-nav-group-title" style={{ marginTop: '14px' }}>Employer Views</div>
              <button
                type="button"
                className={`admin-nav-item ${employerView === 'employer_enquiries' ? 'active' : ''}`}
                onClick={() => setEmployerView('employer_enquiries')}
              >
                <Mail size={16} />
                <span>Staffing Enquiries ({employerEnquiries.length})</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${employerView === 'pending' ? 'active' : ''}`}
                onClick={() => setEmployerView('pending')}
              >
                <Clock size={16} />
                <span>Pending Verification ({pendingEmployerCount})</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${employerView === 'verified' ? 'active' : ''}`}
                onClick={() => setEmployerView('verified')}
              >
                <CheckCircle2 size={16} />
                <span>Verified Employers ({verifiedEmployerCount})</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${employerView === 'all' ? 'active' : ''}`}
                onClick={() => setEmployerView('all')}
              >
                <Building2 size={16} />
                <span>All Employers ({allEmployers.length})</span>
              </button>
              <button
                type="button"
                className={`admin-nav-item ${employerView === 'rejected' ? 'active' : ''}`}
                onClick={() => setEmployerView('rejected')}
              >
                <XCircle size={16} />
                <span>Declined Accounts</span>
              </button>
            </>
          )}
        </nav>

        {/* Sidebar Footer */}
        <div className="admin-sidebar-footer">
          <div className="admin-logged-as">
            <span className="admin-avatar">AD</span>
            <div className="admin-info">
              <span className="admin-name">LICHT Senior Officer</span>
              <span className="admin-role">Super Administrator</span>
            </div>
          </div>
          <button
            className="admin-logout-btn"
            onClick={handleAdminLogout}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
          <Link to="/" className="admin-home-link">
            <Home size={13} /> Exit to Main Site
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="admin-main">
        {/* Top Header Bar with Mode Toggle & Stats */}
        <header className="admin-header">
          <div className="admin-header-title-wrap">
            <div className="admin-role-badge">
              {activeSection === 'dashboard' && <span><LayoutDashboard size={14} /> ADMIN DASHBOARD</span>}
              {activeSection === 'jobseekers' && <span><Users size={14} /> FIND A JOB · JOB SEEKERS</span>}
              {activeSection === 'employers' && <span><Building2 size={14} /> FIND AN EMPLOYEE · EMPLOYERS</span>}
              {activeSection === 'jobs' && <span><Briefcase size={14} /> JOB VACANCIES MANAGEMENT</span>}
              {activeSection === 'contacts' && <span><Mail size={14} /> CONTACT US ENQUIRIES</span>}
            </div>
            <h1 className="admin-page-title">
              {activeSection === 'dashboard' && 'Operations Overview & Recent Enquiries'}
              {activeSection === 'jobseekers' && (
                <>
                  {jobSeekerView === 'applications' && 'Job Applications Pipeline & Internal Remarks'}
                  {jobSeekerView === 'candidates' && 'Registered Job Seekers Directory'}
                  {jobSeekerView === 'compliance' && 'Candidate Compliance & CV Vetting'}
                </>
              )}
              {activeSection === 'employers' && (
                <>
                  {employerView === 'employer_enquiries' && 'Employer Recruitment Enquiries'}
                  {employerView === 'pending' && 'Employer Compliance Verification Desk'}
                  {employerView === 'verified' && 'Verified Healthcare Facilities & Employers'}
                  {employerView === 'rejected' && 'Declined / Query Accounts'}
                  {employerView === 'all' && 'All Registered Employers'}
                </>
              )}
              {activeSection === 'jobs' && 'Job Vacancies & Descriptions Management'}
              {activeSection === 'contacts' && 'Contact Us Form Enquiries'}
            </h1>
            <p className="admin-page-sub">
              Manage job seekers, applications, employer enquiries, job vacancies, and Contact Us submissions.
            </p>
          </div>

          <div className="admin-header-controls">
            <div className="admin-top-toggle">
              <button
                type="button"
                className={`top-toggle-item ${activeSection === 'dashboard' ? 'selected' : ''}`}
                onClick={() => setActiveSection('dashboard')}
              >
                <LayoutDashboard size={15} />
                <span>Dashboard</span>
              </button>
              <button
                type="button"
                className={`top-toggle-item ${activeSection === 'jobseekers' ? 'selected' : ''}`}
                onClick={() => setActiveSection('jobseekers')}
              >
                <Users size={15} />
                <span>Job Seekers</span>
                <span className="toggle-pill">{totalCandidatesCount}</span>
              </button>
              <button
                type="button"
                className={`top-toggle-item ${activeSection === 'employers' ? 'selected' : ''}`}
                onClick={() => setActiveSection('employers')}
              >
                <Building2 size={15} />
                <span>Employers</span>
                {(employerEnquiries.length + pendingEmployerCount) > 0 && (
                  <span className="toggle-pill-alert">{employerEnquiries.length + pendingEmployerCount}</span>
                )}
              </button>
              <button
                type="button"
                className={`top-toggle-item ${activeSection === 'jobs' ? 'selected' : ''}`}
                onClick={() => setActiveSection('jobs')}
              >
                <Briefcase size={15} />
                <span>Jobs</span>
                <span className="toggle-pill">{jobListings.length}</span>
              </button>
              <button
                type="button"
                className={`top-toggle-item ${activeSection === 'contacts' ? 'selected' : ''}`}
                onClick={() => setActiveSection('contacts')}
              >
                <Mail size={15} />
                <span>Contact</span>
                <span className="toggle-pill">{contactEnquiries.length}</span>
              </button>
            </div>
          </div>
        </header>

        {statusNotice && (
          <div className="admin-notice-banner" role="status">
            <CheckCircle2 size={18} />
            <span>{statusNotice}</span>
          </div>
        )}

        {loadError && (
          <div className="admin-login-error" role="alert">
            <AlertTriangle size={16} />
            <span>{loadError}</span>
            <button type="button" className="admin-btn-action-small" onClick={loadAdminData}>Retry</button>
          </div>
        )}

        {/* Action feedback toast */}
        {actionFeedback && (
          <div className={`admin-toast-feedback ${actionFeedback.type}`} role="status">
            {actionFeedback.type === 'approved' ? (
              <>
                <CheckCircle2 size={18} />
                <span>Employer successfully verified and granted full access to LICHT Portal.</span>
              </>
            ) : (
              <>
                <XCircle size={18} />
                <span>Employer registration declined. Their portal access has been removed.</span>
              </>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════
            1. DASHBOARD OVERVIEW
            ══════════════════════════════════════════ */}
        {activeSection === 'dashboard' && (
          <div className="admin-view-container">
            <div className="admin-section-grid">
              <div className="admin-stat-card" onClick={() => { setActiveSection('jobseekers'); setJobSeekerView('candidates'); }}>
                <div className="admin-stat-icon users-icon"><Users size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{totalCandidatesCount}</span>
                  <span className="admin-stat-label">Total Job Seekers</span>
                </div>
              </div>
              <div className="admin-stat-card" onClick={() => { setActiveSection('employers'); setEmployerView('employer_enquiries'); }}>
                <div className="admin-stat-icon pending-icon"><Building2 size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{employerEnquiries.length}</span>
                  <span className="admin-stat-label">Total Employer Enquiries</span>
                </div>
              </div>
              <div className="admin-stat-card" onClick={() => setActiveSection('jobs')}>
                <div className="admin-stat-icon jobs-icon"><Briefcase size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{jobListings.length}</span>
                  <span className="admin-stat-label">Total Job Vacancies ({activeJobsCount} Live)</span>
                </div>
              </div>
              <div className="admin-stat-card" onClick={() => { setActiveSection('jobseekers'); setJobSeekerView('applications'); }}>
                <div className="admin-stat-icon app-icon"><FileText size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{applications.length}</span>
                  <span className="admin-stat-label">Total Applications</span>
                </div>
              </div>
              <div className="admin-stat-card" onClick={() => { setActiveSection('jobseekers'); setJobSeekerView('applications'); }}>
                <div className="admin-stat-icon verified-icon"><Clock size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{pendingApplicationsCount}</span>
                  <span className="admin-stat-label">Pending Applications</span>
                </div>
              </div>
              <div className="admin-stat-card" onClick={() => setActiveSection('contacts')}>
                <div className="admin-stat-icon docs-icon"><Mail size={20} /></div>
                <div className="admin-stat-body">
                  <span className="admin-stat-num">{contactEnquiries.length}</span>
                  <span className="admin-stat-label">Contact Enquiries</span>
                </div>
              </div>
            </div>

            <div className="admin-dash-panel" style={{ marginBottom: '20px' }}>
              <div className="admin-dash-panel-head">
                <h2 className="admin-dash-panel-title">
                  <Calendar size={17} style={{ marginRight: '8px', verticalAlign: 'text-bottom' }} />
                  Scheduled Interview Notifications ({interviewNotifications.length})
                </h2>
                <button
                  type="button"
                  className="admin-btn-action-small"
                  onClick={() => {
                    setActiveSection('jobseekers');
                    setJobSeekerView('applications');
                    setAppStatusFilter('Interview Scheduled');
                  }}
                >
                  View Scheduled Applications
                </button>
              </div>
              {interviewNotifications.length === 0 ? (
                <div className="admin-no-docs-note">
                  No employer-scheduled interview notifications yet. When an employer schedules an interview, both the candidate and admin appear here automatically.
                </div>
              ) : (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Candidate</th>
                        <th>Employer &amp; Role</th>
                        <th>Mode &amp; Location / Link</th>
                        <th>Schedule &amp; Instructions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {interviewNotifications.slice(0, 10).map((ntf: any) => (
                        <tr key={ntf.id}>
                          <td><strong>{ntf.referenceCode}</strong></td>
                          <td>
                            <strong>{ntf.fullName || 'Applicant'}</strong>
                            <span className="cand-email">{ntf.email || '—'}</span>
                            {ntf.telephone && <span className="cand-sub-text">{ntf.telephone}</span>}
                          </td>
                          <td>
                            <strong>{ntf.organisationName || 'Employer'}</strong>
                            <span className="cand-sub-text">{ntf.jobTitle || 'Role'}</span>
                          </td>
                          <td>
                            <span>{ntf.workLocation || 'Offline'}</span>
                            <span className="cand-sub-text">{fmtDate(str(ntf.createdAt))}</span>
                          </td>
                          <td>
                            <div className="admin-notes-cell" style={{ whiteSpace: 'pre-line' }}>
                              {ntf.message}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="admin-dash-panel">
              <div className="admin-dash-panel-head">
                <h2 className="admin-dash-panel-title">Recent Enquiries</h2>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="admin-btn-action-small"
                    onClick={() => { setActiveSection('employers'); setEmployerView('employer_enquiries'); }}
                  >
                    Employer Enquiries ({employerEnquiries.length})
                  </button>
                  <button
                    type="button"
                    className="admin-btn-action-small"
                    onClick={() => setActiveSection('contacts')}
                  >
                    Contact Enquiries ({contactEnquiries.length})
                  </button>
                  <button
                    type="button"
                    className="admin-btn-primary"
                    onClick={() => { setActiveSection('jobs'); openCreateJobModal(); }}
                  >
                    <Plus size={15} /> Add Job Vacancy
                  </button>
                </div>
              </div>

              {recentEnquiries.length === 0 ? (
                <div className="admin-no-docs-note">No enquiries recorded yet.</div>
              ) : (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Category</th>
                        <th>Sender / Organisation</th>
                        <th>Subject / Role</th>
                        <th>Status</th>
                        <th>Received</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentEnquiries.map((enq: any) => (
                        <tr key={enq.id}>
                          <td><strong>{enq.referenceCode}</strong></td>
                          <td><span className="cand-sector-pill">{enq.type}</span></td>
                          <td>
                            <strong>{enq.organisationName || enq.fullName || '—'}</strong>
                            <span className="cand-email">{enq.email || '—'}</span>
                          </td>
                          <td>{enq.jobTitle || enq.subject || enq.enquiryType || 'Enquiry'}</td>
                          <td><span className="cand-exp-pill">{enq.status || 'New'}</span></td>
                          <td>{fmtDate(str(enq.createdAt))}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            2. JOB MANAGEMENT (ADD, EDIT, PUBLISH/UNPUBLISH, DELETE)
            ══════════════════════════════════════════ */}
        {activeSection === 'jobs' && (
          <div className="admin-view-container">
            <div className="admin-jobs-wrapper">
              <div className="admin-filter-bar">
                <div className="admin-search-wrap">
                  <Search size={16} className="admin-search-icon" />
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search jobs by title, sector, location…"
                    value={employerSearch}
                    onChange={e => setEmployerSearch(e.target.value)}
                  />
                </div>
                <div className="admin-filter-group">
                  <select
                    className="admin-select"
                    value={jobStatusFilter}
                    onChange={e => setJobStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses ({jobListings.length})</option>
                    <option value="Active">Published (Active)</option>
                    <option value="Paused">Unpublished (Paused)</option>
                    <option value="Filled">Filled</option>
                  </select>
                  <button type="button" className="admin-btn-primary" onClick={openCreateJobModal}>
                    <Plus size={16} /> Add New Job
                  </button>
                </div>
              </div>

              <div className="admin-jobs-grid">
                {filteredJobs.length === 0 && (
                  <div className="admin-empty-state">
                    <Briefcase size={44} className="admin-empty-icon" />
                    <h3>No vacancies match your filter</h3>
                  </div>
                )}
                {filteredJobs.map(job => (
                  <div key={job.id} className="admin-job-card">
                    <div className="admin-job-top">
                      <span className="admin-job-sector">{job.sector}</span>
                      <span className={`admin-job-status ${job.status.toLowerCase()}`}>
                        {job.status === 'Active' ? 'Published' : job.status === 'Paused' ? 'Unpublished' : job.status}
                      </span>
                    </div>
                    <h3 className="admin-job-title">{job.title}</h3>
                    <div className="admin-job-meta">
                      <span><MapPin size={14} /> {job.location}</span>
                      <span><Briefcase size={14} /> {job.contractType}</span>
                      <span><Clock size={14} /> {job.payRate}</span>
                    </div>
                    {job.summary && <p className="admin-job-summary-snippet">{job.summary}</p>}
                    <div className="admin-job-footer">
                      <div className="admin-job-applicants">
                        <Users size={14} />
                        <strong>{job.applicants.length}</strong> applicants
                      </div>
                      <span className="admin-job-date">{job.code ? `${job.code} · ` : ''}Posted {job.postedDate}</span>
                    </div>
                    <div className="admin-job-actions">
                      <button type="button" className="admin-btn-action-small" onClick={() => openEditJobModal(job)}>
                        <Edit3 size={13} /> Edit
                      </button>
                      <button type="button" className="admin-btn-action-small" onClick={() => handleToggleJobPublish(job)}>
                        <Eye size={13} /> {job.status === 'Active' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button type="button" className="admin-btn-outline-danger" onClick={() => handleDeleteJob(job)}>
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            3. CONTACT US ENQUIRIES MANAGEMENT
            ══════════════════════════════════════════ */}
        {activeSection === 'contacts' && (
          <div className="admin-view-container">
            <div className="admin-applications-wrapper">
              <div className="admin-filter-bar">
                <div className="admin-search-wrap">
                  <Search size={16} className="admin-search-icon" />
                  <input
                    type="text"
                    className="admin-search-input"
                    placeholder="Search contact enquiries by name, email, subject, or message…"
                    value={contactSearch}
                    onChange={e => setContactSearch(e.target.value)}
                  />
                </div>
                <div className="admin-filter-group">
                  <label className="admin-filter-label"><Filter size={14} /> Status:</label>
                  <select
                    className="admin-select"
                    value={enquiryStatusFilter}
                    onChange={e => setEnquiryStatusFilter(e.target.value)}
                  >
                    <option value="ALL">All Statuses ({contactEnquiries.length})</option>
                    <option value="New">New</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Contacted">Contacted</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
              </div>

              {filteredContactEnquiries.length === 0 ? (
                <div className="admin-empty-state">
                  <Mail size={44} className="admin-empty-icon" />
                  <h3>No Contact Us enquiries found</h3>
                </div>
              ) : (
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Ref &amp; Date</th>
                        <th>Sender Details</th>
                        <th>Subject &amp; Message</th>
                        <th>Status</th>
                        <th>Internal Notes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredContactEnquiries.map((enq: any) => (
                        <tr key={enq.id}>
                          <td>
                            <strong>{enq.referenceCode}</strong>
                            <span className="cand-sub-text">{fmtDate(str(enq.createdAt))}</span>
                          </td>
                          <td>
                            <strong>{enq.fullName || '—'}</strong>
                            <span className="cand-email">{enq.email || '—'}</span>
                            {enq.telephone && <span className="cand-sub-text">{enq.telephone}</span>}
                          </td>
                          <td>
                            <strong>{enq.subject || enq.enquiryType || 'General Enquiry'}</strong>
                            <div className="admin-notes-cell" title={enq.message || ''}>
                              {enq.message || '—'}
                            </div>
                          </td>
                          <td>
                            <select
                              className="admin-select"
                              value={enq.status || 'New'}
                              onChange={e => handleEnquiryStatusChange(enq.id, e.target.value)}
                            >
                              <option value="New">New</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Contacted">Contacted</option>
                              <option value="Resolved">Resolved</option>
                              <option value="Closed">Closed</option>
                            </select>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="admin-btn-action-small"
                              onClick={() => {
                                setEnquiryNotesTarget(enq);
                                setEnquiryNotesDraft(enq.adminNotes || '');
                              }}
                            >
                              <MessageSquare size={13} /> {enq.adminNotes ? 'Edit Note' : 'Add Note'}
                            </button>
                            {enq.adminNotes && (
                              <span className="cand-sub-text" style={{ display: 'block', marginTop: '4px' }}>
                                {enq.adminNotes.slice(0, 60)}{enq.adminNotes.length > 60 ? '…' : ''}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════
            4. EMPLOYERS & STAFFING ENQUIRIES
            ══════════════════════════════════════════ */}
        {activeSection === 'employers' && (
          <div className="admin-view-container">
            {employerView === 'employer_enquiries' ? (
              <div className="admin-applications-wrapper">
                <div className="admin-filter-bar">
                  <div className="admin-search-wrap">
                    <Search size={16} className="admin-search-icon" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search by company, contact person, job role, location…"
                      value={employerSearch}
                      onChange={e => setEmployerSearch(e.target.value)}
                    />
                  </div>
                  <div className="admin-filter-group">
                    <label className="admin-filter-label"><Filter size={14} /> Status:</label>
                    <select
                      className="admin-select"
                      value={enquiryStatusFilter}
                      onChange={e => setEnquiryStatusFilter(e.target.value)}
                    >
                      <option value="ALL">All Statuses ({employerEnquiries.length})</option>
                      <option value="New">New</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Contacted">Contacted</option>
                      <option value="Resolved">Resolved</option>
                      <option value="Closed">Closed</option>
                    </select>
                  </div>
                </div>

                {filteredEmployerEnquiries.length === 0 ? (
                  <div className="admin-empty-state">
                    <Building2 size={44} className="admin-empty-icon" />
                    <h3>No employer enquiries found</h3>
                  </div>
                ) : (
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Company &amp; Contact</th>
                          <th>Job Requirements &amp; Headcount</th>
                          <th>Location &amp; Timing</th>
                          <th>Status</th>
                          <th>Internal Notes</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredEmployerEnquiries.map((enq: any) => (
                          <tr key={enq.id}>
                            <td>
                              <strong>{enq.organisationName || 'Employer'}</strong>
                              <span className="cand-sub-text">{enq.fullName || '—'} · {enq.email || '—'}</span>
                              {enq.telephone && <span className="cand-sub-text">{enq.telephone}</span>}
                            </td>
                            <td>
                              <strong>{enq.jobTitle || 'Staffing Requirement'}</strong>
                              <span className="cand-sub-text">
                                {enq.sector || 'Healthcare'} · Staff needed: <strong>{enq.numberOfVacancies || '1'}</strong>
                              </span>
                              {enq.message && (
                                <div className="admin-notes-cell" title={enq.message}>
                                  {enq.message}
                                </div>
                              )}
                            </td>
                            <td>
                              <span>{enq.workLocation || 'UK Wide'}</span>
                              <span className="cand-sub-text">Start: {enq.expectedStartDate || 'Immediate'}</span>
                              <span className="cand-sub-text">{enq.referenceCode}</span>
                            </td>
                            <td>
                              <select
                                className="admin-select"
                                value={enq.status || 'New'}
                                onChange={e => handleEnquiryStatusChange(enq.id, e.target.value)}
                              >
                                <option value="New">New</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </td>
                            <td>
                              <button
                                type="button"
                                className="admin-btn-action-small"
                                onClick={() => {
                                  setEnquiryNotesTarget(enq);
                                  setEnquiryNotesDraft(enq.adminNotes || '');
                                }}
                              >
                                <MessageSquare size={13} /> {enq.adminNotes ? 'Edit Note' : 'Add Note'}
                              </button>
                              {enq.adminNotes && (
                                <span className="cand-sub-text" style={{ display: 'block', marginTop: '4px' }}>
                                  {enq.adminNotes.slice(0, 60)}{enq.adminNotes.length > 60 ? '…' : ''}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            ) : (
              /* Employers List View */
              <div className="admin-employers-wrapper">
                <div className="admin-filter-bar">
                  <div className="admin-search-wrap">
                    <Search size={16} className="admin-search-icon" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search facility name, manager, email, or sector…"
                      value={employerSearch}
                      onChange={e => setEmployerSearch(e.target.value)}
                    />
                  </div>
                  <div className="admin-filter-count">
                    Showing <strong>{filteredEmployers.length}</strong> employer{filteredEmployers.length !== 1 ? 's' : ''}
                  </div>
                </div>

                {filteredEmployers.length === 0 ? (
                  <div className="admin-empty-state">
                    <Building2 size={44} className="admin-empty-icon" />
                    <h3>No employers found</h3>
                    <p>There are no employer accounts matching this filter criteria.</p>
                  </div>
                ) : (
                  <div className="admin-cards-list">
                    {filteredEmployers.map(emp => {
                      const isExpanded = expandedEmployerId === emp.id;
                      const isRejectingThis = rejectingId === emp.id;

                      return (
                        <div key={emp.id} className={`admin-card ${isExpanded ? 'expanded' : ''}`}>
                          {/* Card Summary Row */}
                          <div
                            className="admin-card-header"
                            onClick={() => setExpandedEmployerId(isExpanded ? null : emp.id)}
                          >
                            <div className="admin-card-left">
                              <div className="admin-card-icon">
                                <Building2 size={20} />
                              </div>
                              <div className="admin-card-titles">
                                <div className="admin-title-row">
                                  <h3 className="admin-card-org">{emp.organisationName}</h3>
                                  <span className={`admin-badge-status ${emp.verificationStatus.toLowerCase()}`}>
                                    {emp.verificationStatus === 'Verified' && <CheckCircle2 size={13} />}
                                    {emp.verificationStatus === 'Pending' && <Clock size={13} />}
                                    {emp.verificationStatus === 'Rejected' && <XCircle size={13} />}
                                    {emp.verificationStatus}
                                  </span>
                                  {emp.cqcRating && (
                                    <span className="admin-cqc-tag">CQC: {emp.cqcRating}</span>
                                  )}
                                </div>
                                <div className="admin-card-meta">
                                  <span>{emp.contactName} ({emp.roleTitle})</span>
                                  <span>•</span>
                                  <span>{emp.facilityType}</span>
                                  <span>•</span>
                                  <span>{emp.location}</span>
                                  <span>•</span>
                                  <span>Registered {emp.registrationDate || 'Recently'}</span>
                                </div>
                              </div>
                            </div>

                            <div className="admin-card-right">
                              <div className="admin-doc-count-pill">
                                <FileText size={14} />
                                <span>{emp.uploadedDocuments?.length || 0} docs</span>
                              </div>
                              <button
                                className="admin-expand-btn"
                                aria-label={isExpanded ? 'Collapse' : 'Expand'}
                              >
                                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                              </button>
                            </div>
                          </div>

                          {/* Expanded Card Details */}
                          {isExpanded && (
                            <div className="admin-card-details">
                              <div className="admin-info-grid">
                                <div className="admin-info-item">
                                  <span className="admin-info-label">Contact Person</span>
                                  <span className="admin-info-val">{emp.contactName} ({emp.roleTitle})</span>
                                </div>
                                <div className="admin-info-item">
                                  <span className="admin-info-label">Email Address</span>
                                  <span className="admin-info-val">{emp.email}</span>
                                </div>
                                <div className="admin-info-item">
                                  <span className="admin-info-label">Telephone</span>
                                  <span className="admin-info-val">{emp.phone}</span>
                                </div>
                                <div className="admin-info-item">
                                  <span className="admin-info-label">Company Registration No.</span>
                                  <span className="admin-info-val">{emp.companyNumber || '—'}</span>
                                </div>
                                <div className="admin-info-item">
                                  <span className="admin-info-label">CQC Provider ID</span>
                                  <span className="admin-info-val">{emp.cqcProviderId || '—'}</span>
                                </div>
                                <div className="admin-info-item">
                                  <span className="admin-info-label">Insurance Policy Reference</span>
                                  <span className="admin-info-val">{emp.insurancePolicy || '—'}</span>
                                </div>
                                <div className="admin-info-item admin-full-span">
                                  <span className="admin-info-label">Full Registered Address</span>
                                  <span className="admin-info-val">{emp.registeredAddress || emp.location}</span>
                                </div>
                              </div>

                              {/* Uploaded Compliance Documents */}
                              <div className="admin-docs-block">
                                <h4 className="admin-section-subhead">
                                  <FileText size={15} /> Uploaded Compliance Documentation ({emp.uploadedDocuments?.length || 0})
                                </h4>
                                {emp.uploadedDocuments && emp.uploadedDocuments.length > 0 ? (
                                  <div className="admin-docs-list">
                                    {emp.uploadedDocuments.map(doc => (
                                      <div key={doc.id} className="admin-doc-row">
                                        <div className="admin-doc-left">
                                          <div className="admin-doc-badge">
                                            {(doc.name?.split('.').pop() || 'DOC').toUpperCase().slice(0, 4)}
                                          </div>
                                          <div>
                                            <strong className="admin-doc-title">{doc.name}</strong>
                                            <span className="admin-doc-meta">{doc.type} · {doc.size} · Uploaded: {doc.date}</span>
                                          </div>
                                        </div>
                                        <div className="admin-doc-actions">
                                          {doc.verified ? (
                                            <span className="doc-status-good"><CheckCircle2 size={13} /> Verified</span>
                                          ) : (
                                            <span className="doc-status-pend"><Clock size={13} /> Pending Vetting</span>
                                          )}
                                          <button
                                            className="admin-btn-action-small"
                                            onClick={() => handleDownloadDocument(emp, doc.id, doc.name)}
                                          >
                                            <Download size={13} /> View / Download
                                          </button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                ) : (
                                  <div className="admin-no-docs-note">No documents uploaded for this facility.</div>
                                )}
                              </div>

                              {/* Decision Action Buttons */}
                              <div className="admin-action-row">
                                {isRejectingThis && (
                                  <div className="admin-reject-panel">
                                    <input
                                      type="text"
                                      className="admin-reject-input"
                                      placeholder="Provide compliance query or reason for declining…"
                                      value={rejectReason}
                                      onChange={e => setRejectReason(e.target.value)}
                                    />
                                    <div className="admin-reject-buttons">
                                      <button
                                        className="admin-btn-cancel"
                                        onClick={() => { setRejectingId(null); setRejectReason(''); }}
                                      >
                                        Cancel
                                      </button>
                                      <button
                                        className="admin-btn-danger"
                                        onClick={() => handleReject(emp)}
                                      >
                                        <XCircle size={15} /> Confirm {emp.verificationStatus === 'Verified' ? 'Revoke' : 'Decline'}
                                      </button>
                                    </div>
                                  </div>
                                )}
                                {emp.verificationStatus === 'Pending' && !isRejectingThis && (
                                  <>
                                    <button
                                      className="admin-btn-primary"
                                      onClick={() => handleApprove(emp)}
                                    >
                                      <CheckCircle2 size={16} /> Approve & Grant Verified Access
                                    </button>
                                    <button
                                      className="admin-btn-outline-danger"
                                      onClick={() => setRejectingId(emp.id)}
                                    >
                                      <XCircle size={16} /> Decline Registration
                                    </button>
                                  </>
                                )}

                                {emp.verificationStatus === 'Verified' && !isRejectingThis && (
                                  <button
                                    className="admin-btn-outline-danger"
                                    onClick={() => setRejectingId(emp.id)}
                                  >
                                    <XCircle size={15} /> Revoke / Re-evaluate Compliance
                                  </button>
                                )}

                                {emp.verificationStatus === 'Rejected' && (
                                  <button
                                    className="admin-btn-primary"
                                    onClick={() => handleApprove(emp)}
                                  >
                                    <CheckCircle2 size={15} /> Re-Approve Facility
                                  </button>
                                )}

                                <button
                                  className="admin-btn-delete"
                                  onClick={() => {
                                    if (window.confirm(`Permanently remove ${emp.organisationName}? Their vacancies will be closed.`)) {
                                      handleDeleteEmployer(emp);
                                    }
                                  }}
                                >
                                  Delete Account
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════
            5. JOB SEEKERS & APPLICATIONS MANAGEMENT
            ══════════════════════════════════════════ */}
        {activeSection === 'jobseekers' && (
          <div className="admin-view-container">
            {jobSeekerView === 'applications' ? (
              /* Live Job Applications Pipeline */
              <div className="admin-applications-wrapper">
                <div className="admin-filter-bar">
                  <div className="admin-search-wrap">
                    <Search size={16} className="admin-search-icon" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search applications by candidate, role, or facility…"
                      value={appSearch}
                      onChange={e => setAppSearch(e.target.value)}
                    />
                  </div>
                  <div className="admin-filter-group">
                    <label className="admin-filter-label"><Filter size={14} /> Status:</label>
                    <select
                      className="admin-select"
                      value={appStatusFilter}
                      onChange={e => setAppStatusFilter(e.target.value)}
                    >
                      <option value="All">All Statuses ({applications.length})</option>
                      <option value="New">New</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Interview">Interview</option>
                      <option value="Selected">Selected</option>
                      <option value="Rejected">Rejected</option>
                      <option value="Application Received">Application Received</option>
                      <option value="Interview Scheduled">Interview Scheduled</option>
                      <option value="Offer Extended">Offer Extended</option>
                      <option value="Placed">Placed</option>
                      <option value="Declined">Declined</option>
                    </select>
                  </div>
                </div>

                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Candidate</th>
                        <th>Target Role</th>
                        <th>Facility / Employer</th>
                        <th>Applied Date</th>
                        <th>CV Used</th>
                        <th>Application Status</th>
                        <th>Candidate Note</th>
                        <th>Internal Remarks</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredApplications.map(app => (
                        <tr key={app.id}>
                          <td>
                            <div className="admin-cand-cell">
                              <span className="cand-mini-avatar">{app.candidateName.split(' ').map(n=>n[0]).join('')}</span>
                              <div>
                                <strong>{app.candidateName}</strong>
                                <span className="cand-email">{app.candidateEmail}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <strong>{app.jobTitle}</strong>
                            <span className="cand-sub-text">{app.sector}</span>
                            {app.status === 'Interview Scheduled' && app.interviewSlots && (
                              <span className="cand-sub-text" style={{ color: '#027a48', fontWeight: 600 }}>
                                {app.interviewMode ? `${app.interviewMode} · ` : ''}
                                {app.interviewSlots.split('\n')[0]}
                                {app.interviewLocation ? ` · ${app.interviewLocation}` : ''}
                              </span>
                            )}
                          </td>
                          <td>
                            <span>{app.employerName}</span>
                            <span className="cand-sub-text">{app.location}</span>
                          </td>
                          <td>{app.appliedDate}</td>
                          <td>
                            <span className="cand-sub-text">{app.cvFileName || '—'}</span>
                          </td>
                          <td>
                            <select
                              className={`status-select ${app.status.toLowerCase().replace(/\s+/g, '-')}`}
                              value={app.status}
                              onChange={e => handleApplicationStatusChange(app.id, e.target.value as AdminApplication['status'])}
                            >
                              <option value="New">New</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Interview">Interview</option>
                              <option value="Selected">Selected</option>
                              <option value="Rejected">Rejected</option>
                              <option value="Application Received">Application Received</option>
                              <option value="Interview Scheduled">Interview Scheduled</option>
                              <option value="Offer Extended">Offer Extended</option>
                              <option value="Placed">Placed</option>
                              <option value="Declined">Declined</option>
                            </select>
                          </td>
                          <td>
                            <div className="admin-notes-cell" title={app.candidateNote}>
                              {app.candidateNote || '—'}
                            </div>
                          </td>
                          <td>
                            <button
                              type="button"
                              className="admin-btn-action-small"
                              onClick={() => {
                                setRemarksModalApp(app);
                                setRemarksDraft(app.adminRemarks || '');
                              }}
                            >
                              <MessageSquare size={13} /> {app.adminRemarks ? 'Edit' : 'Add'}
                            </button>
                            {app.adminRemarks && (
                              <span className="cand-sub-text" style={{ display: 'block', marginTop: '4px' }}>
                                {app.adminRemarks.slice(0, 50)}{app.adminRemarks.length > 50 ? '…' : ''}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Candidates Directory & Compliance Desk */
              <div className="admin-candidates-wrapper">
                {/* Advanced Filter Bar for Experience, Sector, Compliance */}
                <div className="admin-filter-bar complex">
                  <div className="admin-search-wrap">
                    <Search size={16} className="admin-search-icon" />
                    <input
                      type="text"
                      className="admin-search-input"
                      placeholder="Search candidates by name, qualification, skills…"
                      value={candidateSearch}
                      onChange={e => setCandidateSearch(e.target.value)}
                    />
                  </div>

                  <div className="admin-filters-inline">
                    {/* Experience Level Dropdown Requested by User */}
                    <div className="admin-filter-item">
                      <label className="admin-filter-label">Experience:</label>
                      <select
                        className="admin-select"
                        value={candidateExpFilter}
                        onChange={e => setCandidateExpFilter(e.target.value)}
                      >
                        <option value="All">All Levels</option>
                        <option value="Student">Student</option>
                        <option value="Fresher">Fresher / Entry level</option>
                        <option value="1+">1+ years of experience</option>
                        <option value="3+">3+ years of experience</option>
                        <option value="5+">5+ years of experience</option>
                        <option value="10+">10+ years of experience</option>
                      </select>
                    </div>

                    {/* Sector Filter */}
                    <div className="admin-filter-item">
                      <label className="admin-filter-label">Sector:</label>
                      <select
                        className="admin-select"
                        value={candidateSectorFilter}
                        onChange={e => setCandidateSectorFilter(e.target.value)}
                      >
                        <option value="All">All Sectors</option>
                        <option value="Care homes">Care homes</option>
                        <option value="Healthcare">Healthcare providers</option>
                      </select>
                    </div>

                    {/* Compliance Filter */}
                    <div className="admin-filter-item">
                      <label className="admin-filter-label">Compliance:</label>
                      <select
                        className="admin-select"
                        value={candidateComplianceFilter}
                        onChange={e => setCandidateComplianceFilter(e.target.value)}
                      >
                        <option value="All">All Statuses</option>
                        <option value="Verified DBS">Verified DBS</option>
                        <option value="Verified Right to Work">Verified Right to Work</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Candidate Cards Grid */}
                <div className="admin-candidates-list">
                  {filteredCandidates.map(cand => {
                    const isExpanded = expandedCandidateId === cand.id;

                    return (
                      <div key={cand.id} className={`admin-cand-card ${isExpanded ? 'open' : ''}`}>
                        <div
                          className="admin-cand-header"
                          onClick={() => setExpandedCandidateId(isExpanded ? null : cand.id)}
                        >
                          <div className="admin-cand-left">
                            <div className="admin-cand-avatar">
                              {cand.avatarInitials}
                            </div>
                            <div className="admin-cand-titles">
                              <div className="cand-name-row">
                                <h3 className="cand-fullname">{cand.name}</h3>
                                <span className="cand-exp-pill">{cand.experienceLevel}</span>
                                <span className="cand-sector-pill">{cand.sector}</span>
                              </div>
                              <p className="cand-headline">{cand.headline}</p>
                              <div className="cand-sub-meta">
                                <span><MapPin size={13} /> {cand.location || 'Location not set'}{cand.postcode ? ` (${cand.postcode})` : ''}</span>
                                <span>•</span>
                                <span><Mail size={13} /> {cand.email}</span>
                                <span>•</span>
                                <span><Phone size={13} /> {cand.phone}</span>
                              </div>
                            </div>
                          </div>

                          <div className="admin-cand-right">
                            <div className="cand-compliance-badges">
                              <span className={`compliance-tag ${cand.dbsVerified ? 'verified' : 'pending'}`}>
                                {cand.dbsVerified ? <Check size={12} /> : <Clock size={12} />}
                                DBS {cand.dbsVerified ? 'Verified' : 'Pending'}
                              </span>
                              <span className={`compliance-tag ${cand.rightToWorkVerified ? 'verified' : 'pending'}`}>
                                {cand.rightToWorkVerified ? <Check size={12} /> : <Clock size={12} />}
                                Right to Work {cand.rightToWorkVerified ? 'Checked' : 'Pending'}
                              </span>
                            </div>
                            <button className="admin-expand-btn" aria-label="Toggle Details">
                              {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                            </button>
                          </div>
                        </div>

                        {/* Expandable Candidate Full Details */}
                        {isExpanded && (
                          <div className="admin-cand-expanded-content">
                            {/* Education Background Section */}
                            <div className="cand-detail-section">
                              <h4 className="cand-section-title">
                                <GraduationCap size={16} /> Education & Academic Qualifications
                              </h4>
                              <div className="cand-edu-list">
                                {cand.education.length === 0 && (
                                  <span className="cand-sub-text">No education recorded.</span>
                                )}
                                {cand.education.map((edu, idx) => (
                                  <div key={idx} className="cand-edu-item">
                                    <div className="edu-dot" />
                                    <div>
                                      <strong className="edu-qual">{edu.qualification}</strong>
                                      <div className="edu-details">
                                        <span>{edu.fieldOfStudy}</span> • <span>{edu.institution}</span> • <span className="edu-year">{edu.graduationYear}</span>
                                      </div>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Skills & Certifications */}
                            <div className="cand-detail-section">
                              <h4 className="cand-section-title">
                                <Award size={16} /> Clinical & Professional Competencies
                              </h4>
                              <div className="cand-skills-chips">
                                {cand.skills.map((skill, sIdx) => (
                                  <span key={sIdx} className="cand-skill-chip">{skill}</span>
                                ))}
                              </div>
                              <div className="cand-certs-list">
                                {cand.certifications.map((cert, cIdx) => (
                                  <div key={cIdx} className="cand-cert-item">
                                    <CheckCircle2 size={13} className="cert-check" />
                                    <span>{cert}</span>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Uploaded CV & Compliance Controls */}
                            <div className="cand-detail-section cv-compliance-box">
                              <div className="cv-info-col">
                                <h4 className="cand-section-title">
                                  <FileText size={16} /> Uploaded Candidate CV
                                </h4>
                                <div className="cand-cv-file">
                                  <FileText size={18} className="cv-icon" />
                                  <div>
                                    <strong>{cand.cvFileName}</strong>
                                    <span>{cand.hasCv ? cand.cvFileSize : "Candidate has not uploaded a CV"}</span>
                                  </div>
                                  {cand.hasCv && (
                                    <button
                                      className="cand-dl-cv-btn"
                                      onClick={() => handleDownloadCandidateCv(cand)}
                                    >
                                      <Download size={14} /> Download CV
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="compliance-controls-col">
                                <h4 className="cand-section-title">
                                  <UserCheck size={16} /> Admin Compliance Verification
                                </h4>
                                <div className="compliance-toggle-buttons">
                                  <button
                                    type="button"
                                    className={`compliance-toggle-btn ${cand.dbsVerified ? 'active' : ''}`}
                                    onClick={() => toggleDBSVerify(cand.id)}
                                  >
                                    {cand.dbsVerified ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                                    <span>{cand.dbsVerified ? 'DBS Verified (Click to Revoke)' : 'Mark DBS Verified'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    className={`compliance-toggle-btn ${cand.rightToWorkVerified ? 'active' : ''}`}
                                    onClick={() => toggleRightToWorkVerify(cand.id)}
                                  >
                                    {cand.rightToWorkVerified ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                                    <span>{cand.rightToWorkVerified ? 'Right-to-Work Verified' : 'Mark Right-to-Work Verified'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    className={`compliance-toggle-btn ${cand.nmcPinVerified ? 'active' : ''}`}
                                    onClick={() => setCompliance(cand, 'nmcPinVerified')}
                                  >
                                    {cand.nmcPinVerified ? <CheckCircle2 size={15} /> : <Clock size={15} />}
                                    <span>{cand.nmcPinVerified ? 'NMC PIN Verified' : 'Mark NMC PIN Verified (nurses)'}</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* MODAL: ADD / EDIT JOB VACANCY */}
        {showJobModal && (
          <div className="admin-modal-overlay" onClick={() => setShowJobModal(false)}>
            <div className="admin-modal-card" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-head">
                <h3>{jobForm.id ? 'Edit Job Vacancy' : 'Add New Job Vacancy'}</h3>
                <button type="button" className="admin-btn-action-small" onClick={() => setShowJobModal(false)}>✕</button>
              </div>
              <form onSubmit={handleSaveJobModal} className="admin-modal-form">
                <div className="admin-modal-grid2">
                  <div>
                    <label className="admin-modal-label">Job Title *</label>
                    <input
                      type="text"
                      className="admin-modal-input"
                      value={jobForm.title}
                      onChange={e => setJobForm({ ...jobForm, title: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="admin-modal-label">Sector *</label>
                    <select
                      className="admin-modal-input"
                      value={jobForm.sector}
                      onChange={e => setJobForm({ ...jobForm, sector: e.target.value })}
                    >
                      <option value="Care homes">Care homes</option>
                      <option value="Healthcare">Healthcare</option>
                      <option value="Supported living">Supported living</option>
                      <option value="Corporate">Corporate</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-modal-label">Location *</label>
                    <input
                      type="text"
                      className="admin-modal-input"
                      value={jobForm.location}
                      onChange={e => setJobForm({ ...jobForm, location: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="admin-modal-label">Employer / Facility Name</label>
                    <input
                      type="text"
                      className="admin-modal-input"
                      value={jobForm.companyName}
                      onChange={e => setJobForm({ ...jobForm, companyName: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="admin-modal-label">Contract Type</label>
                    <select
                      className="admin-modal-input"
                      value={jobForm.contract}
                      onChange={e => setJobForm({ ...jobForm, contract: e.target.value })}
                    >
                      <option value="Permanent">Permanent</option>
                      <option value="Temporary cover">Temporary cover</option>
                      <option value="Full-time">Full-time</option>
                      <option value="Part-time">Part-time</option>
                      <option value="Block booking">Block booking</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-modal-label">Pay Rate</label>
                    <input
                      type="text"
                      className="admin-modal-input"
                      placeholder="e.g. £15.50 – £18.00 / hr"
                      value={jobForm.pay}
                      onChange={e => setJobForm({ ...jobForm, pay: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="admin-modal-label">Working Pattern / Shift</label>
                    <input
                      type="text"
                      className="admin-modal-input"
                      placeholder="e.g. Days / Nights · 37.5 hrs"
                      value={jobForm.workingPattern}
                      onChange={e => setJobForm({ ...jobForm, workingPattern: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="admin-modal-label">Visibility Status</label>
                    <select
                      className="admin-modal-input"
                      value={jobForm.status}
                      onChange={e => setJobForm({ ...jobForm, status: e.target.value as JobFormState['status'] })}
                    >
                      <option value="Active">Published (Active)</option>
                      <option value="Paused">Unpublished (Paused)</option>
                      <option value="Filled">Filled</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="admin-modal-label">Role Summary / Description</label>
                  <textarea
                    className="admin-modal-textarea"
                    value={jobForm.summary}
                    onChange={e => setJobForm({ ...jobForm, summary: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-modal-label">Key Responsibilities (one per line)</label>
                  <textarea
                    className="admin-modal-textarea"
                    value={jobForm.whatRoleInvolvesText}
                    onChange={e => setJobForm({ ...jobForm, whatRoleInvolvesText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-modal-label">Candidate Requirements (one per line)</label>
                  <textarea
                    className="admin-modal-textarea"
                    value={jobForm.whatYouBringText}
                    onChange={e => setJobForm({ ...jobForm, whatYouBringText: e.target.value })}
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.88rem' }}>
                  <input
                    type="checkbox"
                    checked={jobForm.urgentCover}
                    onChange={e => setJobForm({ ...jobForm, urgentCover: e.target.checked })}
                  />
                  <span>Mark as Urgent Cover / Featured Vacancy</span>
                </label>
                <div className="admin-modal-footer">
                  <button type="button" className="admin-btn-cancel" onClick={() => setShowJobModal(false)}>Cancel</button>
                  <button type="submit" className="admin-btn-primary" disabled={isSavingJob}>
                    {isSavingJob ? 'Saving…' : (jobForm.id ? 'Save Changes' : 'Create Vacancy')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: APPLICATION INTERNAL REMARKS */}
        {remarksModalApp && (
          <div className="admin-modal-overlay" onClick={() => setRemarksModalApp(null)}>
            <div className="admin-modal-card" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-head">
                <h3>Internal Remarks — {remarksModalApp.candidateName}</h3>
                <button type="button" className="admin-btn-action-small" onClick={() => setRemarksModalApp(null)}>✕</button>
              </div>
              <form onSubmit={handleSaveApplicationRemarks} className="admin-modal-form">
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
                  Role: <strong>{remarksModalApp.jobTitle}</strong> ({remarksModalApp.status}). Visible to administrators only.
                </p>
                <textarea
                  className="admin-modal-textarea"
                  placeholder="Enter screening feedback, interview notes, or placement remarks…"
                  value={remarksDraft}
                  onChange={e => setRemarksDraft(e.target.value)}
                />
                <div className="admin-modal-footer">
                  <button type="button" className="admin-btn-cancel" onClick={() => setRemarksModalApp(null)}>Cancel</button>
                  <button type="submit" className="admin-btn-primary">Save Remarks</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL: ENQUIRY INTERNAL NOTES */}
        {enquiryNotesTarget && (
          <div className="admin-modal-overlay" onClick={() => setEnquiryNotesTarget(null)}>
            <div className="admin-modal-card" onClick={e => e.stopPropagation()}>
              <div className="admin-modal-head">
                <h3>Internal Notes — {enquiryNotesTarget.referenceCode}</h3>
                <button type="button" className="admin-btn-action-small" onClick={() => setEnquiryNotesTarget(null)}>✕</button>
              </div>
              <form onSubmit={handleSaveEnquiryNotes} className="admin-modal-form">
                <p style={{ margin: 0, fontSize: '0.86rem', color: '#475569' }}>
                  {enquiryNotesTarget.organisationName || enquiryNotesTarget.fullName} ({enquiryNotesTarget.email})
                </p>
                <textarea
                  className="admin-modal-textarea"
                  placeholder="Record follow-up calls, assigned consultant, or internal notes…"
                  value={enquiryNotesDraft}
                  onChange={e => setEnquiryNotesDraft(e.target.value)}
                />
                <div className="admin-modal-footer">
                  <button type="button" className="admin-btn-cancel" onClick={() => setEnquiryNotesTarget(null)}>Cancel</button>
                  <button type="submit" className="admin-btn-primary">Save Notes</button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminPortal;
