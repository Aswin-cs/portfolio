import React, { useState, useEffect, useRef } from 'react';
import { useSpring, useTrail, animated, config } from 'react-spring';
import GithubIcon from '../icons/GithubIcon';
import ResumeIcon from '../icons/ResumeIcon';
import DecryptedText from '../DecryptedText/DecryptedText';
import VariableProximity from '../VariableProximity/VariableProximity';
import './GithubProfile.css';


const GithubProfile = () => {
  const [hoveredGithub, setHoveredGithub] = useState(false);
  const [hoveredResume, setHoveredResume] = useState(false);
  const [inView, setInView] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
        }
      },
      { threshold: 0.3 }
    );
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const trail = useTrail(3, {
    opacity: inView ? 1 : 0,
    transform: inView ? 'translateY(0px)' : 'translateY(60px)',
    config: { mass: 1, tension: 120, friction: 14 }
  });

  const springPropsGithub = useSpring({
    transform: hoveredGithub ? 'scale(1.05) translateY(-5px)' : 'scale(1) translateY(0px)',
    boxShadow: hoveredGithub
      ? '0 20px 40px rgba(0, 0, 0, 0.5), 0 0 20px rgba(255, 255, 255, 0.1)'
      : '0 10px 20px rgba(0, 0, 0, 0.3), 0 0 0px rgba(255, 255, 255, 0)',
    config: config.wobbly
  });

  const springPropsResume = useSpring({
    transform: hoveredResume ? 'scale(1.05) translateY(-5px)' : 'scale(1) translateY(0px)',
    boxShadow: hoveredResume
      ? '0 20px 40px rgba(0, 0, 0, 0.5), 0 0 20px rgba(255, 255, 255, 0.1)'
      : '0 10px 20px rgba(0, 0, 0, 0.3), 0 0 0px rgba(255, 255, 255, 0)',
    config: config.wobbly
  });

  return (
    <div ref={containerRef} className="github-profile-container">
      <animated.h1 style={trail[0]} className="sync-logic-heading">
        <DecryptedText
          text="SYNC_LOGIC"
          isInView={inView}
          animateOn="both"
          speed={50}
          scrambleSteps={2}
          characters="SYNC_LOG01358"
          charClassName="sync-logic-letter"
          charStyle={(index) => ({ animationDelay: `${index * 0.16}s` })}
        />
      </animated.h1>
      <animated.h3 style={trail[1]} className="sync-logic-subheading">
        <VariableProximity
          label="Ready to collaborate with me? Let's build something amazing together."
          fromFontVariationSettings="'wght' 340, 'opsz' 16"
          toFontVariationSettings="'wght' 760, 'opsz' 72"
          radius={140}
          falloff="gaussian"
          smoothing={10}
          lift={3.5}
          scaleAmount={0.14}
          idleWave
        />
      </animated.h3>

      <animated.div style={trail[2]} className="action-boxes">
        <animated.a
          href="https://github.com/Aswin-cs"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="View Aswin's GitHub Profile"
          className="github-profile-box cursor-target"
          style={springPropsGithub}
          onMouseEnter={() => setHoveredGithub(true)}
          onMouseLeave={() => setHoveredGithub(false)}
        >
          <div className="github-icon-wrapper">
            <GithubIcon isHovered={hoveredGithub} className="github-icon" />
          </div>
          <div className="github-info">
            <span className="github-username">@Aswin-cs</span>
            <span className="github-cta">View GitHub Profile</span>
          </div>
        </animated.a>

        <animated.a
          href="/Aswin_Vijayan_Resume.pdf"
          target="_blank"
          rel="noopener noreferrer"
          download="Aswin_Vijayan_Resume.pdf"
          aria-label="Download Aswin's Resume PDF"
          className="github-profile-box cursor-target"
          style={springPropsResume}
          onMouseEnter={() => setHoveredResume(true)}
          onMouseLeave={() => setHoveredResume(false)}
        >
          <div className="github-icon-wrapper">
            <ResumeIcon isHovered={hoveredResume} className="github-icon" />
          </div>
          <div className="github-info">
            <span className="github-username">Resume</span>
            <span className="github-cta">Download PDF</span>
          </div>
        </animated.a>
      </animated.div>
    </div>
  );
};

export default GithubProfile;
