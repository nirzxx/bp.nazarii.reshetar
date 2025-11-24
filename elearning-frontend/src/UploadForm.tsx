import React, { useState } from 'react';
import axios from 'axios';

interface Course {
  id: number;
  title: string;
  modules: { id: number; title: string }[];
}

interface Props {
  myCourses: Course[];
}

const UploadForm: React.FC<Props> = ({ myCourses }) => {
  const [courseId, setCourseId] = useState<number | null>(null);
  const [moduleId, setModuleId] = useState<number | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState('');

  const handleCourseSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = Number(e.target.value);
    setCourseId(val);
    setModuleId(null); // reset module selection
  };

  const handleModuleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setModuleId(Number(e.target.value));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFile(e.target.files?.[0] || null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!moduleId || !file) {
      setStatus('Vyberte kurz, modul a súbor');
      return;
    }
    const formData = new FormData();
    formData.append('moduleId', moduleId + '');
    formData.append('file', file);
    try {
      await axios.post('http://localhost:3000/attachments/upload', formData);
      setStatus('Súbor bol úspešne nahratý!');
    } catch (err) {
      setStatus('Chyba pri nahrávaní');
    }
  };

  return (
    <div className="card mb20" style={{ maxWidth: 400, margin: '2rem auto' }}>
      <h2 className="section-title m0">Nahrať súbor do modulu</h2>
      <form onSubmit={handleSubmit} className="create-course-form" style={{ flexDirection: 'column', gap: 8 }}>
        <select className="input-field" required onChange={handleCourseSelect} value={courseId ?? ''}>
          <option value="">Vybrať kurz</option>
          {myCourses.map(course => (
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
        <select className="input-field" required disabled={!courseId} onChange={handleModuleSelect} value={moduleId ?? ''}>
          <option value="">Vybrať modul</option>
          {myCourses.find(c => c.id === courseId)?.modules.map(m => (
            <option key={m.id} value={m.id}>{m.title}</option>
          ))}
        </select>
        <input className="input-field" type="file" required onChange={handleFileChange} />
        <button type="submit" className="btn-primary w100">Nahrať</button>
      </form>
      <div style={{marginTop:'1rem',color:'green'}}>{status}</div>
    </div>
  );
};

export default UploadForm;
