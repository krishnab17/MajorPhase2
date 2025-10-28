// PATH: resume-builder/client/src/pages/JobsList.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../configs/api';
import { ExternalLink } from 'lucide-react';

const PortalIcon = ({ portal }) => {
  const cls = 'inline-block align-middle mr-1';
  if (portal === 'linkedin') return <img className={cls} alt="LinkedIn" src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/linkedin.svg" width="16" />;
  if (portal === 'indeed')  return <img className={cls} alt="Indeed"  src="https://cdn.jsdelivr.net/gh/simple-icons/simple-icons/icons/indeed.svg" width="16" />;
  if (portal === 'naukri')  return <img className={cls} alt="Naukri"  src="https://static.naukimg.com/s/4/100/i/naukri_Logo.png" width="16" />;
  if (portal === 'foundit') return <img className={cls} alt="Foundit" src="https://img.foundit.in/logo.png" width="16" />;
  return <ExternalLink size={16} className={cls} />;
};

export default function JobsList() {
  const { resumeId } = useParams();
  const { token } = useSelector((s) => s.auth);
  const navigate = useNavigate();
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/api/jobs/by-resume/${resumeId}`, {
          headers: { Authorization: token },
        });
        setJobs(data.jobs || []);
      } catch (e) {
        console.error('Jobs error:', e.response?.data || e.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [resumeId, token]);

  return (
    <div className="max-w-5xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Jobs for your Resume</h1>

      {loading ? (
        <p>Loading jobs…</p>
      ) : jobs.length === 0 ? (
        <p className="text-slate-600">No jobs found. Please try again later.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {jobs.map((job) => (
            <div key={job.id} className="border rounded-xl p-4 bg-white shadow-sm hover:shadow-md transition">
              <h2 className="font-semibold text-lg">{job.title}</h2>
              <p className="text-sm text-slate-600">{[job.company, job.location].filter(Boolean).join(' • ')}</p>

              <div className="mt-3 flex items-center gap-3">
                {job.apply_url && (
                  <a className="text-blue-600 hover:underline text-sm" href={job.apply_url} target="_blank" rel="noreferrer">
                    <PortalIcon portal={job.portal} /> Apply
                  </a>
                )}
                <button
                    onClick={() => navigate(
                     `/match/${resumeId}/${job.id}`,
                    { state: { job } }  // MUST pass full job object
                     )}
                    className="text-white bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded text-sm"
                >
                Check match
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
