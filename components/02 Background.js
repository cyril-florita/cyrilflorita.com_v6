const Background = ( { bgImage = "/img/cyril-profile-w-a-smile.jpg" } ) => {
  return (
    <div className="cyril-section cyril-op-space-90" id="background">
      {/* Kept clear of the text (2026-12-07; they sat behind the heading and paragraphs): the large one in the
          top-right corner, partly off screen, the small one low between the photo and the text, and two more (no
          satellites, which would land on the text) peeking in at the top left, under the logo, and at the bottom
          right. Positions in vh like their sizes, checked 1280×800 to 2560×1440: none comes within ~35px of the text. */}
      <div
        className="cyril-bg-item cyril-bg-item-large"
        style={{ top: "-28vh", right: "-10vh" }}
      />
      <div
        className="cyril-bg-item"
        style={{ bottom: "-15vh", left: "calc(50% - 30vh)", transform: "rotate(0deg)" }}
      />
      <div className="cyril-bg-item cyril-bg-item-solo" style={{ top: "8vh", left: "-28vh" }} />
      <div className="cyril-bg-item cyril-bg-item-solo" style={{ bottom: "-6vh", right: "-6vh" }} />
      <div className="cyril-section-glow" aria-hidden="true" />
      <div className="container">
        <div className="row justify-content-between align-items-center">
          
          <div className="col-xl-4">
            <div className="cyril-about-person cyril-mb-30">
              {/* its intrinsic size, so the page reserves the photo's space before it loads (on a phone the
                  text below jumped down when it arrived: Lighthouse read CLS 0.22, 2026-11-26) */}
              <img
                src={bgImage}
                alt="Cyril Florita"
                className="cyril-avatar"
                width={597}
                height={598}
              />
            </div>
          </div>

          <div className="col-xl-7">
            <div className="row">
              <div className="col-xl-12">
                <p className="cyril-upper subheader">
                &#91; My <span className="cyril-accent">background</span> &#93;
                </p>
                <h2 className="cyril-up cyril-mb-30 glitch" data-text="About Me">About Me</h2>
                <p className="cyril-mb-20">
                  
                  I've built a reputation as a versatile Designer and Developer who crafts thoughtful, beautiful, and functional digital experiences.
                </p>
                <p className="cyril-mb-20">
                  I've consistently <strong className="cyril-accent">enhanced product value</strong>, <strong className="cyril-accent">driven marketing success</strong>, and <strong className="cyril-accent">delivered measurable business growth</strong> through cross-functional collaboration and creative problem-solving. 
                </p>
                <p>
                  And I've done so across non-profits, software firms, design agencies, printing companies, and entertainment industries.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Background;