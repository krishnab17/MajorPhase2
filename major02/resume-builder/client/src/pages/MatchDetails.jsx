// PATH: resume-builder/client/src/pages/MatchDetails.jsx
import React, { useEffect, useState } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../configs/api';
import './MatchDetails.css';

export default function MatchDetails() {
  const { resumeId } = useParams();
  const { state } = useLocation();
  const { job } = state || {};
  const { token } = useSelector((s) => s.auth);
  const navigate = useNavigate();

  const [match, setMatch] = useState(null);
  const [roadmap, setRoadmap] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [improveLoading, setImproveLoading] = useState(false);
  const [improvement, setImprovement] = useState(null);

  useEffect(() => {
    if (!job) {
      setError('Job data missing. Please go back.');
      setLoading(false);
      return;
    }
    const fetchMatchData = async () => {
      try {
        const { data } = await api.post('/api/match', { resumeId, job }, {
          headers: { Authorization: token }
        });
        if (!data.match) throw new Error('Match data missing');
        setMatch(data.match);

        if (data.match.missing_skills.length > 0) {
          const roadmapRes = await api.post('/api/roadmap', {
            missingSkills: data.match.missing_skills,
            weeks: 4
          }, {
            headers: { Authorization: token }
          });
          setRoadmap(roadmapRes.data.roadmap || []);
        }
      } catch (e) {
        console.error('Match details error:', e);
        setError('Failed to load match details.');
      } finally {
        setLoading(false);
      }
    };
    fetchMatchData();
  }, [resumeId, job, token]);

  const handleImproveResume = async () => {
    setImproveLoading(true);
    try {
      // Combine relevant resume sections (for example, professional summary + skills)
      // Adjust this as needed if you store resume data differently
      const { data } = await api.post('/api/ai/improve-resume', {
        resumeText: match.resume_text || '',
        jobDesc: job.description || ''
      }, { headers: { Authorization: token } });
      setImprovement(data.suggestions || 'No suggestions returned.');
    } catch (err) {
      console.error('Improve Resume error:', err);
      setImprovement('Could not generate suggestions.');
    } finally {
      setImproveLoading(false);
    }
  };

  if (loading) return <p className="loading">Loading match details...</p>;
  if (error) return (
    <div className="error">
      <p>{error}</p>
      <button onClick={() => navigate(-1)} className="btn-back">← Back</button>
    </div>
  );

  return (
    <div className="match-container">
      <h2 className="title">{match.job_title}</h2>
      <p className="subtitle">{match.company} • {match.location}</p>
      <p className="score">Match Score: {(match.score * 100).toFixed(1)}%</p>

      <div className="skills-section">
        <h3>Matching Skills</h3>
        {match.matching_skills.length ? (
          <ul>
            {match.matching_skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        ) : <p>None</p>}
      </div>

      <div className="skills-section">
        <h3>Missing Skills</h3>
        {match.missing_skills.length ? (
          <ul>
            {match.missing_skills.map((skill) => (
              <li key={skill}>{skill}</li>
            ))}
          </ul>
        ) : <p>No gaps!</p>}
      </div>

      {/* New button to call Gemini AI for resume improvements */}
      {job && (
        <button
          onClick={handleImproveResume}
          className="improve-btn px-4 py-2 bg-blue-600 text-white rounded mt-4"
          disabled={improveLoading}
        >
          {improveLoading ? 'Improving resume...' : 'Improve Resume for this Job'}
        </button>
      )}

      {/* Display Gemini AI suggestions */}
      {improvement && (
        <div className="improvement-section mt-4">
          <h3>AI Resume Suggestions</h3>
          <pre className="bg-gray-100 p-3 rounded whitespace-pre-wrap">{improvement}</pre>
        </div>
      )}

      {roadmap.length > 0 && (
        <div className="roadmap-section">
          <h3>Learning Roadmap</h3>
          {roadmap.map((r) => (
            <div key={r.skill} className="roadmap-block">
              <h4>{r.skill}</h4>
              <ul>
                {r.plan.map((week) => (
                  <li key={week.week}>
                    <strong>Week {week.week}:</strong>
                    {week.resources.map((res, idx) => (
                      <span key={idx}>
                        {' '}
                        <a href={res.url} target="_blank" rel="noreferrer">
                          {res.title}
                        </a>
                        {/* Display provider if present */}
                        {res.provider && <em> ({res.provider})</em>}
                        {idx < week.resources.length - 1 ? ',' : ''}
                      </span>
                    ))}
                  </li>
                ))}
              </ul>
              <p className="outcome">{r.outcome}</p>
            </div>
          ))}
        </div>
      )}
      <button onClick={() => navigate(-1)} className="btn-back">← Back to Jobs</button>
    </div>
  );
}
