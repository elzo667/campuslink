import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute';
import { FullPageSpinner } from './components/States';

// Chargement différé des pages : le bundle initial reste léger (important sur mobile).
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const Feed = lazy(() => import('./pages/Feed'));
const PublicationDetail = lazy(() => import('./pages/PublicationDetail'));
const PublicationNew = lazy(() => import('./pages/PublicationEditor').then((m) => ({ default: m.PublicationNew })));
const PublicationEdit = lazy(() => import('./pages/PublicationEditor').then((m) => ({ default: m.PublicationEdit })));
const MyProfile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.MyProfile })));
const UserProfile = lazy(() => import('./pages/Profile').then((m) => ({ default: m.UserProfile })));
const Messages = lazy(() => import('./pages/Messages'));
const Assistant = lazy(() => import('./pages/Assistant'));
const NotFound = lazy(() => import('./pages/NotFound'));

export default function App() {
  return (
    <Suspense fallback={<FullPageSpinner />}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="/connexion" element={<Login />} />
          <Route path="/inscription" element={<Register />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPassword />} />
        </Route>
        {/* Liens reçus par courriel : accessibles connecté ou non. */}
        <Route path="/reinitialiser" element={<ResetPassword />} />
        <Route path="/verifier-courriel" element={<VerifyEmail />} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout />}>
            <Route index element={<Feed />} />
            <Route path="/publier" element={<PublicationNew />} />
            <Route path="/publications/:id" element={<PublicationDetail />} />
            <Route path="/publications/:id/modifier" element={<PublicationEdit />} />
            <Route path="/profil" element={<MyProfile />} />
            <Route path="/utilisateurs/:id" element={<UserProfile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/messages/:userId" element={<Messages />} />
            <Route path="/assistant" element={<Assistant />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  );
}
