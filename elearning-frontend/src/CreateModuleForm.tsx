import React, { useState } from 'react';
import axios from 'axios';

interface Course {
  id: number;
  title: string;
}

interface Props {
  myCourses: Course[];
  token: string;
  onModuleCreated?: () => void;
}

const CreateModuleForm: React.FC<Props> = ({ myCourses, token, onModuleCreated }) => {
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.post('http://localhost:3000/modules', {
        title, 
        description,
        courseId: +courseId,
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTitle('');
      setDescription('');
      setCourseId('');
      if(onModuleCreated) onModuleCreated();
      alert('Modul bol vytvorený!');
    } catch {
      alert('Chyba pri vytváraní modulu');
    }
  };

  return (
    <div className="card mb20" style={{ maxWidth: 400, margin: '2rem auto' }}>
      <h2 className="section-title m0">Vytvoriť modul</h2>
      <form onSubmit={handleSubmit} className="create-course-form" style={{ flexDirection: 'column', gap: 8 }}>
        <select className="input-field" required value={courseId} onChange={e=>setCourseId(e.target.value)}>
          <option value="">Vybrať kurz</option>
          {myCourses.map(course=>(
            <option key={course.id} value={course.id}>{course.title}</option>
          ))}
        </select>
        <input className="input-field" required value={title} onChange={e=>setTitle(e.target.value)} placeholder="Názov modulu"/>
        <textarea className="input-field" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Popis (nepovinné)"/>
        <button type="submit" className="btn-primary w100">Vytvoriť</button>
      </form>
    </div>
  );
};

export default CreateModuleForm;
