import { useEffect, useRef, useState } from 'react';
import { Booth } from './components/camera/Booth';
import { Editor } from './components/editor/Editor';
import { Landing } from './components/landing/Landing';
import { LegalPage } from './components/privacy/LegalPage';
import { RotatePrompt } from './components/ui/RotatePrompt';
import { Welcome } from './components/privacy/Welcome';
import { useI18n } from './i18n';
import { type DocRoute, type Route, useHashRoute } from './lib/useHashRoute';
import { useEdition } from './session/useEdition';
import { usePhotoSession } from './session/usePhotoSession';

export default function App() {
  const { lang, t } = useI18n();
  const [route, go] = useHashRoute();
  const session = usePhotoSession(4);
  const editionApi = useEdition(lang);
  const { followInterface } = editionApi;
  // The privacy notice greets every visit. Kept in memory, not storage, so it
  // returns on each fresh load and the site stores nothing beyond the language.
  const [welcomed, setWelcomed] = useState(false);
  // Where to return from the policy page.
  const policyFrom = useRef<Route>('home');

  // An untouched page follows the interface language; edited copy never changes.
  useEffect(() => {
    followInterface(lang);
  }, [lang, followInterface]);

  // The editor needs a full set of photographs; otherwise send people to the booth.
  const needsPhotos = route === 'editor' && !session.complete;
  useEffect(() => {
    if (needsPhotos) go(session.filled > 0 ? 'booth' : 'home');
  }, [needsPhotos, go, session.filled]);

  useEffect(() => {
    document.title =
      route === 'privacy'
        ? t.meta.titlePrivacy
        : route === 'terms'
          ? t.meta.titleTerms
          : route === 'about'
            ? t.meta.titleAbout
          : !welcomed
          ? t.meta.titleHome
          : route === 'booth'
            ? t.meta.titleBooth
            : route === 'editor'
              ? t.meta.titleEditor
              : t.meta.titleHome;
  }, [route, t, welcomed]);

  const isLegal = route === 'privacy' || route === 'terms' || route === 'about';
  const openLegal = (doc: DocRoute) => {
    if (!isLegal) policyFrom.current = route;
    go(doc);
  };
  const openPolicy = () => openLegal('privacy');
  const openTerms = () => openLegal('terms');
  const openAbout = () => openLegal('about');

  let screen;
  let key: string = route;
  if (route === 'privacy' || route === 'terms' || route === 'about')
    screen = <LegalPage doc={route} onBack={() => go(policyFrom.current)} onHome={() => go('home')} onOpen={openLegal} />;
  else if (!welcomed) {
    key = 'welcome';
    screen = (
      <Welcome
        onContinue={() => {
          setWelcomed(true);
          // Continuing never opens the camera: a deep link to the booth lands on
          // the front page, and the reader opens the booth themselves.
          if (route === 'booth') go('home');
          else window.scrollTo({ top: 0 });
        }}
        onPolicy={openPolicy}
        onTerms={openTerms}
      />
    );
  } else if (route === 'booth') screen = <Booth session={session} onDone={() => go('editor')} onHome={() => go('home')} onPrivacy={openPolicy} />;
  else if (route === 'editor' && session.complete)
    screen = (
      <Editor
        photos={session.photos}
        editionApi={editionApi}
        onHome={() => go('home')}
        onBackToBooth={() => go('booth')}
        onNewSession={() => {
          session.reset();
          // A background photo is the reader's own picture: it goes with the session.
          editionApi.clearUpload();
          go('booth');
        }}
        onPrivacy={openPolicy}
        onTerms={openTerms}
      />
    );
  else
    screen = (
      <Landing
        onStart={() => go('booth')}
        onHome={() => go('home')}
        onPrivacy={openPolicy}
        onTerms={openTerms}
        onAbout={openAbout}
        layout={editionApi.edition.templateId}
        onLayout={editionApi.setTemplate}
      />
    );

  // Keyed by screen only: a language change never remounts a screen.
  return (
    <>
      <div key={key} className="screen-in">
        {screen}
      </div>
      {/* Only the camera booth needs landscape. */}
      {key === 'booth' && <RotatePrompt />}
    </>
  );
}
