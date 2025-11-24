import { useState } from 'react';
import axios from 'axios';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import './App.css';
import UploadForm from './UploadForm';
import CreateModuleForm from './CreateModuleForm';

function App() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [token, setToken] = useState('');
  const [userRole, setUserRole] = useState('');
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [availableCourses, setAvailableCourses] = useState<any[]>([]);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  
  // Словацькі підписи
  const t = {
    login: 'Prihlásenie',
    register: 'Registrácia',
    name: 'Meno',
    email: 'E-mail',
    password: 'Heslo',
    student: 'Študent',
    teacher: 'Učiteľ',
    noAccount: 'Nemáte účet? Registrácia',
    hasAccount: 'Už máte účet? Prihlásenie',
    loginBtn: 'Prihlásiť sa',
    registerBtn: 'Registrovať sa',
    logout: 'Odhlásiť sa',
    myCourses: 'Moje kurzy',
    availableCourses: 'Dostupné kurzy',
    createCourse: 'Vytvoriť kurz',
    newCourse: 'Nový kurz',
    courseName: 'Názov kurzu',
    enroll: 'Zapísať sa',
    removeCourse: 'Odstrániť kurz',
    updateCourses: 'Aktualizovať',
    successLogin: '✅ Prihlásenie úspešné!',
    successRegister: '✅ Registrácia úspešná! Teraz sa môžete prihlásiť.',
    successEnroll: '🎉 Ste zapísaný na kurz!',
    successCourse: '✅ Kurz vytvorený!',
    successRemove: '✅ Kurz bol odstránený!',
    warningName: '⚠️ Zadajte názov kurzu',
    errorLoad: '❌ Nepodarilo sa načítať kurzy',
    errorEnroll: '❌ Nepodarilo sa zapísať na kurz',
    noCourses: 'Nemáte zatiaľ žiadne kurzy',
    emptyList: 'Kliknite na "Dostupné kurzy" pre zobrazenie',
  };

  const handleAuth = async () => {
    const url = isLogin
      ? 'http://localhost:3000/auth/login'
      : 'http://localhost:3000/auth/register';
    const data = isLogin
      ? { email, password }
      : { email, password, name, role };
    try {
      const response = await axios.post(url, data);
      if (isLogin) {
        setToken(response.data.token);
        setUserRole(response.data.role);
        toast.success(t.successLogin, { position: 'bottom-right' });
      } else {
        toast.success(t.successRegister, { position: 'bottom-right' });
        setIsLogin(true);
      }
    } catch (error: any) {
      toast.error(`❌ ${error.response?.data?.message || 'Chyba!'}`, { position: 'bottom-right' });
    }
  };
  const fetchMyCourses = async () => {
    try {
      const response = await axios.get('http://localhost:3000/courses/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyCourses(response.data);
    } catch {
      toast.error(t.errorLoad, { position: 'bottom-right' });
    }
  };
  const fetchAvailableCourses = async () => {
    try {
      const response = await axios.get('http://localhost:3000/courses', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const myCoursesResponse = await axios.get('http://localhost:3000/courses/my', {
        headers: { Authorization: `Bearer ${token}` }
      });
      const myCoursesIds = myCoursesResponse.data.map((enrollment: any) => enrollment.course.id);
      const available = response.data.filter((course: any) => !myCoursesIds.includes(course.id));
      setAvailableCourses(available);
    } catch {
      toast.error(t.errorLoad, { position: 'bottom-right' });
    }
  };
  const enrollInCourse = async (courseId: number) => {
    try {
      await axios.post(
        `http://localhost:3000/courses/${courseId}/enroll`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(t.successEnroll, { position: 'bottom-right' });
      await fetchMyCourses();
      await fetchAvailableCourses();
    } catch {
      toast.error(t.errorEnroll, { position: 'bottom-right' });
    }
  };
  const fetchTeacherCourses = async () => {
    try {
      const response = await axios.get('http://localhost:3000/courses/created', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMyCourses(response.data);
    } catch {
      toast.error(t.errorLoad, { position: 'bottom-right' });
    }
  };
  const deleteCourse = async (courseId: number, courseName: string) => {
    if (!window.confirm(`Naozaj chcete odstrániť kurz "${courseName}"?`)) return;
    try {
      await axios.delete(`http://localhost:3000/courses/${courseId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success(t.successRemove, { position: 'bottom-right' });
      await fetchTeacherCourses();
    } catch {
      toast.error('❌ Chyba pri odstraňovaní kurzu', { position: 'bottom-right' });
    }
  };
  const createCourse = async () => {
    if (!newCourseTitle.trim()) {
      toast.warning(t.warningName, { position: 'bottom-right' });
      return;
    }
    try {
      await axios.post('http://localhost:3000/courses',
        { title: newCourseTitle },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success(t.successCourse, { position: 'bottom-right' });
      setNewCourseTitle('');
      await fetchTeacherCourses();
    } catch {
      toast.error('❌ Chyba pri vytváraní kurzu', { position: 'bottom-right' });
    }
  };
  const logout = () => {
    setToken('');
    setUserRole('');
    setMyCourses([]);
    setAvailableCourses([]);
  };

  // AUTH
  if (!token) {
    return (
      <div className="auth-container">
        <div className="card">
          <h1 className="title yellow">{isLogin ? t.login : t.register}</h1>
          <div className="form-group">
            <input type="email" placeholder={t.email} value={email} onChange={e => setEmail(e.target.value)} className="input-field" />
            <input type="password" placeholder={t.password} value={password} onChange={e => setPassword(e.target.value)} className="input-field" />
            {!isLogin && (
              <>
                <input type="text" placeholder={t.name} value={name} onChange={e => setName(e.target.value)} className="input-field" />
                <select value={role} onChange={e => setRole(e.target.value as any)} className="input-field">
                  <option value="STUDENT">{t.student}</option>
                  <option value="TEACHER">{t.teacher}</option>
                </select>
              </>
            )}
          </div>
          <button onClick={handleAuth} className="btn-primary w100 mt15">{isLogin ? t.loginBtn : t.registerBtn}</button>
          <button onClick={() => setIsLogin(!isLogin)} className="toggle-btn">{isLogin ? t.noAccount : t.hasAccount}</button>
        </div>
        <ToastContainer position="bottom-right" autoClose={2000} />
      </div>
    );
  }

  // Študent
  if (userRole === 'STUDENT') {
    return (
      <div>
        <header className="header">
          <div className="header-content">
            <h1 className="header-title">Panel študenta</h1>
            <button onClick={logout} className="btn-danger">{t.logout}</button>
          </div>
        </header>
        <main className="container">
          <div className="actions">
            <button onClick={fetchMyCourses} className="btn-primary flex1">{t.myCourses}</button>
            <button onClick={fetchAvailableCourses} className="btn-secondary flex1">{t.availableCourses}</button>
          </div>
          <section className="section">
            <h2 className="section-title">{t.myCourses}</h2>
            {myCourses.length === 0 ? (
              <div className="empty-message">{t.noCourses}</div>
            ) : (
              <div className="grid">
                {myCourses.map((enrollment: any) => (
                  <div key={enrollment.id} className="course-card">
                    <h3 className="course-title">{enrollment.course.title}</h3>
                    <p className="course-author">{enrollment.course.creator?.name || 'Neznáme'}</p>
                    <span className="badge-enrolled">✓ Zapísaný</span>
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="section">
            <h2 className="section-title">{t.availableCourses}</h2>
            {availableCourses.length === 0 ? (
              <div className="empty-message">{t.emptyList}</div>
            ) : (
              <div className="grid">
                {availableCourses.map((course: any) => (
                  <div key={course.id} className="course-card course-card-secondary">
                    <h3 className="course-title">{course.title}</h3>
                    <p className="course-author">{course.creator?.name || 'Neznáme'}</p>
                    <button onClick={() => enrollInCourse(course.id)} className="btn-primary w100 mt10">{t.enroll}</button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </main>
        <ToastContainer position="bottom-right" autoClose={2000} />
      </div>
    );
  }

 // Učiteľ
if (userRole === 'TEACHER') {
  return (
    <div>
      <header className="header">
        <div className="header-content">
          <h1 className="header-title">Panel učiteľa</h1>
          <button onClick={logout} className="btn-danger">{t.logout}</button>
        </div>
      </header>
      <main className="container">
        {/* Форма створення нового курсу */}
        <div className="card mb20">
          <h2 className="section-title m0">{t.newCourse}</h2>
          <div className="create-course-form">
            <input type="text" placeholder={t.courseName} value={newCourseTitle} onChange={e => setNewCourseTitle(e.target.value)} className="input-field" />
            <button onClick={createCourse} className="btn-primary w100">{t.createCourse}</button>
          </div>
        </div>
        {/* Ось тут вставляєш створення МОДУЛЯ */}
        <CreateModuleForm myCourses={myCourses} token={token} onModuleCreated={fetchTeacherCourses} />
        {/* Список курсів */}
        <section className="section w100">
          <div className="section-top-row">
            <h2 className="section-title">{t.myCourses}</h2>
            <button onClick={fetchTeacherCourses} className="btn-secondary">{t.updateCourses}</button>
          </div>
          {myCourses.length === 0 ? (
            <div className="empty-message">{t.noCourses}</div>
          ) : (
            <div className="grid">
              {myCourses.map((course: any) => (
                <div key={course.id} className="course-card border-primary">
                  <div className="course-card-top">
                    <h3 className="course-title">{course.title}</h3>
                    <span className="icon">🔧</span>
                  </div>
                  <p className="course-author">📊 Študenti: {course.enrollments?.length || 0}</p>
                  <p className="course-author">📚 Modulov: {course.modules?.length || 0}</p>
                  <button onClick={() => deleteCourse(course.id, course.title)} className="btn-danger w100 mt10">🗑️ {t.removeCourse}</button>
                </div>
              ))}
            </div>
          )}
        </section>
        {/* Upload файл у модуль */}
        <UploadForm myCourses={myCourses} />
      </main>
      <ToastContainer position="bottom-right" autoClose={2000} />
    </div>
  );
}


  return null;
}
export default App;
