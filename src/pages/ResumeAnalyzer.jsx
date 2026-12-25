import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './ResumeAnalyzer.css';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches backend upload limit)

const SAMPLE_JD_PLACEHOLDER =
    'e.g., We are seeking a Software Engineer proficient in JavaScript, React, Node.js, Express, MongoDB, and SQL. Experience with Git, HTML, CSS, problem solving, and strong communication skills is highly valued...';

function formatFileSize(bytes) {
    if (!bytes || bytes <= 0) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    const kb = bytes / 1024;
    if (kb < 1024) return `${kb.toFixed(1)} KB`;
    return `${(kb / 1024).toFixed(2)} MB`;
}

function formatSkillLabel(skill) {
    const specialCases = {
        javascript: 'JavaScript',
        'node.js': 'Node.js',
        mongodb: 'MongoDB',
        sql: 'SQL',
        html: 'HTML',
        css: 'CSS',
        git: 'Git',
    };
    const lower = String(skill).toLowerCase();
    if (specialCases[lower]) return specialCases[lower];
    return lower.replace(/\b\w/g, (char) => char.toUpperCase());
}

function getScoreMeta(score) {
    if (score >= 75) {
        return {
            label: 'Strong Match',
            color: '#16a34a',
            badgeBg: '#dcfce7',
            badgeColor: '#15803d',
        };
    }
    if (score >= 50) {
        return {
            label: 'Good Match',
            color: '#2563eb',
            badgeBg: '#dbeafe',
            badgeColor: '#1d4ed8',
        };
    }
    return {
        label: 'Needs Improvement',
        color: '#d97706',
        badgeBg: '#fef3c7',
        badgeColor: '#b45309',
    };
}

function isValidPdfFile(file) {
    if (!file) return false;
    return (
        file.type === 'application/pdf' ||
        file.name?.toLowerCase().endsWith('.pdf')
    );
}

/* ── Inline SVG Icons (clean, consistent stroke style) ─────────── */
function BackArrowIcon() {
    return (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M19 12H5" />
            <path d="m12 19-7-7 7-7" />
        </svg>
    );
}

function SparklesIcon({ size = 16 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
        </svg>
    );
}

function UploadCloudIcon() {
    return (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
            <path d="M12 12v9" />
            <path d="m16 16-4-4-4 4" />
        </svg>
    );
}

function PdfFileIcon() {
    return (
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
            <path d="M14 2v4a2 2 0 0 0 2 2h4" />
            <path d="M10 13H8v5" />
            <path d="M8 16h1.5" />
            <path d="M13 13v5h1.5a1.5 1.5 0 0 0 0-3H13" />
        </svg>
    );
}

function CheckCircleIcon({ size = 16 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <path d="m9 12 2 2 4-4" />
        </svg>
    );
}

function AlertCircleIcon({ size = 18 }) {
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
    );
}

function RefreshIcon() {
    return (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
            <path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
            <path d="M8 16H3v5" />
        </svg>
    );
}

/* ── Animated Circular ATS Gauge ───────────────────────────────── */
function AtsScoreGauge({ score }) {
    const safeScore = Math.max(0, Math.min(100, Number(score) || 0));
    const [displayScore, setDisplayScore] = useState(0);
    const meta = getScoreMeta(safeScore);

    const radius = 68;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (displayScore / 100) * circumference;

    useEffect(() => {
        setDisplayScore(0);
        const timer = setTimeout(() => {
            setDisplayScore(safeScore);
        }, 40);
        return () => clearTimeout(timer);
    }, [safeScore]);

    return (
        <>
            <div className="ra-gauge-wrap" role="img" aria-label={`ATS Match Score ${safeScore} percent, ${meta.label}`}>
                <svg className="ra-gauge-svg" viewBox="0 0 160 160">
                    <circle className="ra-gauge-track" cx="80" cy="80" r={radius} />
                    <circle
                        className="ra-gauge-progress"
                        cx="80"
                        cy="80"
                        r={radius}
                        stroke={meta.color}
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                    />
                </svg>
                <div className="ra-gauge-center">
                    <div className="ra-score-value">{safeScore}%</div>
                    <div className="ra-score-caption">ATS Score</div>
                </div>
            </div>
            <span
                className="ra-score-badge"
                style={{ backgroundColor: meta.badgeBg, color: meta.badgeColor }}
            >
                {meta.label}
            </span>
        </>
    );
}

export default function ResumeAnalyzer() {
    const navigate = useNavigate();
    const fileInputRef = useRef(null);
    const topRef = useRef(null);
    const resultsRef = useRef(null);

    const [resume, setResume] = useState(null);
    const [jobDescription, setJobDescription] = useState('');
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [fieldError, setFieldError] = useState(''); // 'resume' | 'jd' | ''
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        if (result && resultsRef.current) {
            resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [result]);

    const handleBack = () => {
        if (window.history.length > 1) {
            navigate(-1);
        } else {
            navigate('/student');
        }
    };

    const handleSelectFile = (file) => {
        if (!file) return;

        if (!isValidPdfFile(file)) {
            setError('Only PDF files are supported. Please upload a valid .pdf resume.');
            setFieldError('resume');
            return;
        }

        if (file.size > MAX_FILE_SIZE_BYTES) {
            setError('Your PDF exceeds the 5 MB file size limit. Please upload a smaller file.');
            setFieldError('resume');
            return;
        }

        setResume(file);
        setResult(null);
        setError('');
        setFieldError('');
    };

    const handleFileInputChange = (e) => {
        const selected = e.target.files?.[0];
        handleSelectFile(selected);
    };

    const handleRemoveFile = () => {
        setResume(null);
        setResult(null);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!loading && !isDragging) {
            setIsDragging(true);
        }
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.currentTarget.contains(e.relatedTarget)) return;
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (loading) return;

        const droppedFile = e.dataTransfer?.files?.[0];
        handleSelectFile(droppedFile);
    };

    const handleDropzoneKeyDown = (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
        }
    };

    const analyzeResume = async () => {
        if (loading) return;

        if (!resume) {
            setError('Please upload your PDF resume before running the analysis.');
            setFieldError('resume');
            return;
        }

        if (!jobDescription.trim()) {
            setError('Please enter a job description to compare your resume against.');
            setFieldError('jd');
            return;
        }

        setLoading(true);
        setError('');
        setFieldError('');
        setResult(null);

        try {
            const formData = new FormData();
            formData.append('resume', resume);
            formData.append('jobDescription', jobDescription);

            const response = await fetch('/api/resume/analyze', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || 'Resume analysis failed. Please try again.');
            }

            setResult(data);
        } catch (err) {
            console.error('Resume Analysis Error:', err);
            setError(err.message || 'Something went wrong while analyzing your resume.');
        } finally {
            setLoading(false);
        }
    };

    const handleResetAll = () => {
        setResume(null);
        setJobDescription('');
        setResult(null);
        setError('');
        setFieldError('');
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
        topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    // Derive transparent, strictly factual Strengths, Weaknesses, and Actionable Suggestions from API response
    const analysisInsights = useMemo(() => {
        if (!result) return null;

        const matched = Array.isArray(result.matchedSkills) ? result.matchedSkills : [];
        const missing = Array.isArray(result.missingSkills) ? result.missingSkills : [];
        const total = typeof result.totalRequiredSkills === 'number'
            ? result.totalRequiredSkills
            : matched.length + missing.length;
        const score = Number(result.estimatedMatchScore) || 0;
        const rawSuggestions = Array.isArray(result.suggestions) ? result.suggestions : [];

        const strengths = [];
        if (matched.length > 0) {
            strengths.push(
                `Matched ${matched.length} of ${total} required skill${total === 1 ? '' : 's'} detected in the job description (${score}% match).`
            );
            const previewList = matched.slice(0, 5).map(formatSkillLabel).join(', ');
            const extraCount = matched.length > 5 ? ` and ${matched.length - 5} more` : '';
            strengths.push(`Verified alignment on key competencies: ${previewList}${extraCount}.`);
        }
        if (total > 0 && missing.length === 0) {
            strengths.push('Complete keyword coverage for all skills identified in this job posting.');
        } else if (score >= 75) {
            strengths.push('Strong ATS keyword readiness for initial automated screening.');
        }
        if (strengths.length === 0) {
            strengths.push(
                total === 0
                    ? 'PDF text was parsed successfully; add clear technical skill keywords to the job description for detailed matching.'
                    : 'Resume uploaded and parsed cleanly; adding relevant job-specific skills will improve your score.'
            );
        }

        const weaknesses = [];
        if (total === 0) {
            weaknesses.push(
                'No recognized skill keywords were found in the pasted job description. Include explicit technical or soft skills for a richer comparison.'
            );
        } else if (missing.length > 0) {
            weaknesses.push(
                `Missing ${missing.length} skill${missing.length === 1 ? '' : 's'} requested in the job description: ${missing.map(formatSkillLabel).join(', ')}.`
            );
            if (score < 50) {
                weaknesses.push(
                    `Current ATS score (${score}%) is below 50%, which may trigger automated screening filters.`
                );
            } else if (score < 75) {
                weaknesses.push(
                    `Match score (${score}%) is moderate; closing the remaining ${missing.length} skill gap${missing.length === 1 ? '' : 's'} can lift you into the Strong Match tier (75%+).`
                );
            }
        } else {
            weaknesses.push(
                'No skill gaps were detected from the parsed job description. Focus on quantifying project outcomes and impact.'
            );
        }

        const suggestions = rawSuggestions.map((text, idx) => ({
            title: idx === 0 ? 'Primary Recommendation' : `Recommendation ${idx + 1}`,
            text,
        }));

        if (missing.length > 0) {
            suggestions.push({
                title: 'Highlight Relevant Experience',
                text: `If you already have hands-on experience with ${missing.slice(0, 4).map(formatSkillLabel).join(', ')}, mention those exact terms in your Skills, Projects, or Experience bullet points so ATS parsers detect them.`,
            });
            suggestions.push({
                title: 'Target Skill Upskilling',
                text: `Prioritize building a concise project or certification around ${missing.slice(0, 3).map(formatSkillLabel).join(', ')} before applying.`,
            });
        }

        return {
            matched,
            missing,
            total,
            score,
            strengths,
            weaknesses,
            suggestions,
        };
    }, [result]);

    return (
        <div className="ra-page" ref={topRef}>
            {/* ── Header Section ──────────────────────────────────────── */}
            <header className="ra-header">
                <div className="ra-header-top">
                    <button
                        type="button"
                        className="ra-back-btn"
                        onClick={handleBack}
                        aria-label="Go back to previous page"
                    >
                        <BackArrowIcon />
                        <span>Back</span>
                    </button>

                    <span className="ra-ai-badge">
                        <SparklesIcon size={14} />
                        <span>AI-Powered ATS Matcher</span>
                    </span>
                </div>

                <div className="ra-header-main">
                    <div>
                        <h1 className="ra-title">AI Resume Analyzer</h1>
                        <p className="ra-subtitle">
                            Discover how well your resume matches your dream job.
                        </p>
                    </div>
                    <div className="ra-meta-pill">
                        <span>PDF resumes up to 5 MB</span>
                        <span aria-hidden="true">•</span>
                        <span>Instant skill gap check</span>
                    </div>
                </div>
            </header>

            {/* ── Input Workspace ─────────────────────────────────────── */}
            <div className="row g-4 align-items-stretch">
                {/* Resume Upload Card */}
                <div className="col-12 col-lg-5">
                    <section className="ra-card ra-card-interactive h-100 d-flex flex-column">
                        <div className="ra-card-header">
                            <div>
                                <h2 className="ra-card-title">
                                    <span className="ra-step-tag">1</span>
                                    <span>Upload Resume</span>
                                </h2>
                                <p className="ra-card-hint">
                                    Upload your latest resume in PDF format.
                                </p>
                            </div>
                        </div>

                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={handleFileInputChange}
                            className="d-none"
                            aria-label="Upload PDF resume"
                        />

                        {!resume ? (
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => fileInputRef.current?.click()}
                                onKeyDown={handleDropzoneKeyDown}
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`ra-dropzone flex-grow-1 ${isDragging ? 'is-dragging' : ''} ${fieldError === 'resume' ? 'is-error' : ''}`}
                                aria-label="Drop your resume here or browse files"
                            >
                                <div className="ra-dropzone-icon">
                                    <UploadCloudIcon />
                                </div>
                                <div className="ra-dropzone-title">
                                    Drop your resume here or{' '}
                                    <span className="ra-browse-link">browse files</span>
                                </div>
                                <p className="ra-dropzone-sub">
                                    Supports PDF files up to 5 MB
                                </p>
                            </div>
                        ) : (
                            <div
                                onDragOver={handleDragOver}
                                onDragLeave={handleDragLeave}
                                onDrop={handleDrop}
                                className={`ra-file-uploaded flex-grow-1 ${isDragging ? 'is-dragging' : ''}`}
                            >
                                <div className="ra-upload-status-row">
                                    <span className="ra-status-pill">
                                        <CheckCircleIcon size={14} />
                                        <span>Uploaded successfully</span>
                                    </span>
                                    <span className="small muted">PDF Document</span>
                                </div>

                                <div className="ra-file-details">
                                    <div className="ra-pdf-badge">
                                        <PdfFileIcon />
                                    </div>
                                    <div className="ra-file-meta">
                                        <div className="ra-file-name" title={resume.name}>
                                            {resume.name}
                                        </div>
                                        <div className="ra-file-size">
                                            {formatFileSize(resume.size)} • Ready to analyze
                                        </div>
                                    </div>
                                </div>

                                <div className="ra-file-actions">
                                    <button
                                        type="button"
                                        className="ra-btn-subtle"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={loading}
                                    >
                                        Replace file
                                    </button>
                                    <button
                                        type="button"
                                        className="ra-btn-subtle is-danger"
                                        onClick={handleRemoveFile}
                                        disabled={loading}
                                    >
                                        Remove
                                    </button>
                                </div>
                            </div>
                        )}
                    </section>
                </div>

                {/* Job Description Input Card */}
                <div className="col-12 col-lg-7">
                    <section className="ra-card ra-card-interactive h-100 d-flex flex-column">
                        <div className="ra-card-header">
                            <div>
                                <h2 className="ra-card-title">
                                    <span className="ra-step-tag">2</span>
                                    <span>Job Description</span>
                                </h2>
                                <p className="ra-card-hint">
                                    Paste the role responsibilities, required skills, and qualifications for accurate skill matching.
                                </p>
                            </div>

                            <div className="ra-jd-meta">
                                <span className="ra-char-count">
                                    {jobDescription.length.toLocaleString()} chars
                                </span>
                                {jobDescription.length > 0 && (
                                    <button
                                        type="button"
                                        className="ra-clear-link"
                                        onClick={() => {
                                            setJobDescription('');
                                            if (fieldError === 'jd') setFieldError('');
                                        }}
                                        disabled={loading}
                                    >
                                        Clear
                                    </button>
                                )}
                            </div>
                        </div>

                        <label htmlFor="ra-job-description" className="visually-hidden">
                            Job Description
                        </label>
                        <textarea
                            id="ra-job-description"
                            className={`ra-textarea flex-grow-1 ${fieldError === 'jd' ? 'is-error' : ''}`}
                            placeholder={SAMPLE_JD_PLACEHOLDER}
                            value={jobDescription}
                            onChange={(e) => {
                                setJobDescription(e.target.value);
                                if (fieldError === 'jd' && e.target.value.trim()) {
                                    setFieldError('');
                                    setError('');
                                }
                            }}
                            rows={8}
                            disabled={loading}
                        />
                    </section>
                </div>
            </div>

            {/* ── Inline Validation / Error Feedback ──────────────────── */}
            {error && (
                <div className="ra-alert" role="alert">
                    <div className="ra-alert-content">
                        <AlertCircleIcon size={18} />
                        <div>
                            <span>{error}</span>
                        </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                        {resume && jobDescription.trim() && !loading && (
                            <button
                                type="button"
                                className="ra-btn-subtle"
                                onClick={analyzeResume}
                            >
                                Try Again
                            </button>
                        )}
                        <button
                            type="button"
                            className="ra-alert-close"
                            onClick={() => {
                                setError('');
                                setFieldError('');
                            }}
                            aria-label="Dismiss error"
                        >
                            ×
                        </button>
                    </div>
                </div>
            )}

            {/* ── Analyze CTA Bar ─────────────────────────────────────── */}
            <div className="ra-action-bar">
                <div className="ra-action-note">
                    {resume && jobDescription.trim() ? (
                        <>
                            <CheckCircleIcon size={16} />
                            <span>Resume and job description are ready for analysis.</span>
                        </>
                    ) : (
                        <span>Upload a PDF resume and paste a job description to begin.</span>
                    )}
                </div>

                <button
                    type="button"
                    className="ra-analyze-btn"
                    onClick={analyzeResume}
                    disabled={loading}
                    aria-busy={loading}
                >
                    {loading ? (
                        <>
                            <span className="ra-spinner" aria-hidden="true" />
                            <span>Analyzing your resume...</span>
                        </>
                    ) : (
                        <>
                            <SparklesIcon size={18} />
                            <span>Analyze Resume</span>
                        </>
                    )}
                </button>
            </div>

            {/* ── Processing Feedback Banner ──────────────────────────── */}
            {loading && (
                <div className="ra-loading-banner" role="status" aria-live="polite">
                    <div className="spinner-border spinner-border-sm text-primary" aria-hidden="true" />
                    <div>
                        <div className="ra-loading-title">Analyzing your resume...</div>
                        <div className="ra-loading-sub">
                            Extracting PDF text and comparing your skills against the job requirements.
                        </div>
                    </div>
                </div>
            )}

            {/* ── Analysis Results Dashboard ──────────────────────────── */}
            {result && analysisInsights && (
                <section
                    ref={resultsRef}
                    className="ra-results-section"
                    aria-label="Resume Analysis Results"
                >
                    <div className="ra-results-header">
                        <div>
                            <h2 className="ra-results-title">Resume Analysis Results</h2>
                            <p className="ra-results-sub">
                                Match breakdown for <strong>{resume?.name || 'your resume'}</strong>
                            </p>
                        </div>

                        <button
                            type="button"
                            className="ra-reset-btn"
                            onClick={handleResetAll}
                        >
                            <RefreshIcon />
                            <span>Analyze Another Resume</span>
                        </button>
                    </div>

                    <div className="row g-4">
                        {/* ATS Match Score Card */}
                        <div className="col-12 col-lg-4">
                            <div className="ra-card ra-card-interactive ra-score-card">
                                <h3 className="ra-card-title mb-1">ATS Match Score</h3>
                                <p className="ra-card-hint">
                                    Based on detected skill alignment
                                </p>

                                <AtsScoreGauge score={analysisInsights.score} />

                                <div className="ra-score-metrics">
                                    <div className="ra-metric-item">
                                        <div className="ra-metric-num">{analysisInsights.matched.length}</div>
                                        <div className="ra-metric-lbl">Matched</div>
                                    </div>
                                    <div className="ra-metric-item">
                                        <div className="ra-metric-num">{analysisInsights.missing.length}</div>
                                        <div className="ra-metric-lbl">Missing</div>
                                    </div>
                                    <div className="ra-metric-item">
                                        <div className="ra-metric-num">{analysisInsights.total}</div>
                                        <div className="ra-metric-lbl">Detected</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Matched & Missing Skills Cards */}
                        <div className="col-12 col-lg-8 d-flex flex-column gap-4">
                            {/* Matched Skills */}
                            <div className="ra-card ra-card-interactive">
                                <div className="ra-section-label-row">
                                    <h3 className="ra-card-title">Matched Skills</h3>
                                    <span className="ra-count-chip is-success">
                                        {analysisInsights.matched.length} matched
                                    </span>
                                </div>

                                {analysisInsights.matched.length > 0 ? (
                                    <div className="ra-skills-wrap">
                                        {analysisInsights.matched.map((skill, index) => (
                                            <span key={index} className="ra-skill-pill is-matched">
                                                <CheckCircleIcon size={14} />
                                                <span>{formatSkillLabel(skill)}</span>
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="ra-empty-inline">
                                        No matching skills from the job description were found in your resume.
                                    </div>
                                )}
                            </div>

                            {/* Missing Skills */}
                            <div className="ra-card ra-card-interactive flex-grow-1">
                                <div className="ra-section-label-row">
                                    <h3 className="ra-card-title">Missing Skills</h3>
                                    <span className="ra-count-chip is-warning">
                                        {analysisInsights.missing.length} missing
                                    </span>
                                </div>

                                {analysisInsights.missing.length > 0 ? (
                                    <div className="ra-skills-wrap">
                                        {analysisInsights.missing.map((skill, index) => (
                                            <span key={index} className="ra-skill-pill is-missing">
                                                <AlertCircleIcon size={14} />
                                                <span>{formatSkillLabel(skill)}</span>
                                            </span>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="ra-empty-inline">
                                        Great job — none of the detected job description skills are missing from your resume.
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Resume Strengths */}
                        <div className="col-12 col-md-6">
                            <div className="ra-card ra-card-interactive h-100">
                                <div className="ra-card-header">
                                    <div>
                                        <h3 className="ra-card-title">Resume Strengths</h3>
                                        <p className="ra-card-hint">
                                            Positive findings from your skill match
                                        </p>
                                    </div>
                                </div>

                                <ul className="ra-findings-list">
                                    {analysisInsights.strengths.map((item, idx) => (
                                        <li key={idx} className="ra-finding-item is-strength">
                                            <span className="ra-finding-icon text-success">
                                                <CheckCircleIcon size={17} />
                                            </span>
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        {/* Resume Weaknesses */}
                        <div className="col-12 col-md-6">
                            <div className="ra-card ra-card-interactive h-100">
                                <div className="ra-card-header">
                                    <div>
                                        <h3 className="ra-card-title">Resume Weaknesses</h3>
                                        <p className="ra-card-hint">
                                            Constructive areas to strengthen before applying
                                        </p>
                                    </div>
                                </div>

                                <ul className="ra-findings-list">
                                    {analysisInsights.weaknesses.map((item, idx) => (
                                        <li key={idx} className="ra-finding-item is-weakness">
                                            <span className="ra-finding-icon text-warning">
                                                <AlertCircleIcon size={17} />
                                            </span>
                                            <span>{item}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        {/* Improvement Suggestions */}
                        <div className="col-12">
                            <div className="ra-card ra-card-interactive">
                                <div className="ra-card-header">
                                    <div>
                                        <h3 className="ra-card-title">Improvement Suggestions</h3>
                                        <p className="ra-card-hint">
                                            Actionable steps to boost your ATS compatibility
                                        </p>
                                    </div>
                                </div>

                                <div className="ra-suggestions-list">
                                    {analysisInsights.suggestions.map((item, idx) => (
                                        <div key={idx} className="ra-suggestion-card">
                                            <div className="ra-suggestion-num">{idx + 1}</div>
                                            <div>
                                                <div className="ra-suggestion-title">{item.title}</div>
                                                <p className="ra-suggestion-text">{item.text}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>
            )}
        </div>
    );
}
