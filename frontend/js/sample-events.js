/* Frontend-only event examples used when the event API is unavailable. */
(function () {
  'use strict';

  const eventDate = (days, hour = 10) => {
    const date = new Date();
    date.setDate(date.getDate() + days);
    date.setHours(hour, 0, 0, 0);
    return date.toISOString();
  };

  const examples = [
    ['Hands-On Design Thinking Workshop', 'Education', 'Community Learning Center', 8, 10, 8, 40,
      'Work in small teams on practical design challenges, share ideas and learn a simple process for turning problems into useful solutions.', true],
    ['City Career and Internship Fair', 'Business', 'Grand Convention Center, Main Hall', 12, 9, 0, 300,
      'Meet local employers, training programs and career mentors. Bring your CV, ask questions and explore entry-level opportunities.', true],
    ['Education and Scholarship Open Day', 'Education', 'City Learning Center', 16, 9, 0, 180,
      'Explore study programs, short courses and scholarship options. Join mini-lessons and talk with instructors and student advisors.', true],
    ['Community 3-on-3 Basketball Tournament', 'Sports', 'Community Stadium, Outdoor Courts', 20, 8, 10, 120,
      'Bring a team or join as an individual for a friendly 3-on-3 tournament. Beginners and experienced players are welcome.', true],
    ['CV Writing and Interview Practice', 'Business', 'Innovation Hub, Room 1', 10, 13, 10, 35,
      'Improve your CV and practice common interview questions with friendly career coaches. Bring a draft for personal feedback.', false],
    ['Python for Beginners Workshop', 'Technology', 'Innovation Hub, Computer Lab', 14, 10, 15, 28,
      'Learn variables, conditions and loops by building small programs with a coach. No previous coding experience is needed.', false],
    ['Public Speaking for Beginners', 'Education', 'City Library, Workshop Room', 18, 14, 6, 24,
      'Practice structuring a short talk, presenting to a small group and sharing ideas with confidence in a supportive space.', false],
    ['Beginner Badminton Skills Clinic', 'Sports', 'Riverside Sports Center, Court 2', 22, 8, 8, 24,
      'Learn grip, footwork and basic shots with a coach. Rackets and shuttlecocks are available to borrow.', false],
    ['Career Paths in Digital Technology', 'Business', 'Grand Convention Center, Hall B', 25, 17, 0, 100,
      'Hear from people working in software, design, data and cybersecurity. Ask about entry-level roles and skills employers value.', false],
    ['Study Smarter Learning Lab', 'Education', 'City Library, Learning Room', 28, 10, 5, 30,
      'Try active recall, spaced practice and simple planning tools in this hands-on session for students and lifelong learners.', false],
    ['Community Football Skills and Scrimmage', 'Sports', 'Community Stadium', 31, 16, 5, 40,
      'Warm up with passing and ball-control drills, then join a friendly small-sided game. All experience levels are welcome.', false],
    ['Web Design Starter Workshop', 'Technology', 'City Learning Center, Lab 1', 34, 13, 16, 28,
      'Create a responsive web page while learning HTML and CSS through guided practice. Bring a laptop if you have one.', false],
    ['Meet Local Employers Networking Night', 'Business', 'Riverside Meeting Hall', 37, 18, 5, 80,
      'Meet hiring teams and early-career professionals in a relaxed setting. Short introductions make it easy to get started.', false],
    ['Everyday English Conversation Club', 'Education', 'Community Learning Center', 40, 14, 4, 24,
      'Build speaking and listening confidence through friendly small-group activities. All levels are welcome.', false],
    ['Weekend 5K Run and Training Basics', 'Sports', 'Central Park, Gate B', 43, 6, 10, 180,
      'Run or walk a friendly 5K at your own pace, with a group warm-up and tips for building a safe running routine.', false],
    ['Robotics and Sensors Maker Workshop', 'Technology', 'Innovation Hub, Maker Space', 46, 14, 20, 26,
      'Build a small sensor project with step-by-step guidance and learn how simple inputs and outputs work.', false],
    ['Hands-On Science Discovery Day', 'Education', 'Northside Learning Lab', 49, 9, 12, 50,
      'Explore science through safe, guided activities. Designed for curious learners ages 12 and up; materials are provided.', false],
    ['Career Planning and Portfolio Clinic', 'Business', 'City Learning Center', 52, 13, 8, 32,
      'Choose strong project examples, shape a clear portfolio and map out next steps with help from experienced mentors.', false],
    ['Move Together: Beginner Yoga', 'Sports', 'Central Park Activity Lawn', 55, 7, 6, 30,
      'A gentle outdoor class focused on balance, mobility and breathing. Bring a mat if you have one.', false],
    ['Intro to Data and Visualization', 'Technology', 'Grand Convention Center, Lab A', 58, 9, 18, 32,
      'Explore a sample dataset, make a clear chart and practice communicating what the numbers show.', false],
  ];

  window.BOOKVENT_SAMPLE_EVENTS = examples.map(([title, category, location, days, hour, price, capacity, description, featured], index) => ({
    id: `sample-${String(index + 1).padStart(2, '0')}`,
    title,
    category,
    location,
    event_date: eventDate(days, hour),
    price,
    capacity,
    available_seats: capacity,
    description,
    is_featured: featured,
    is_sample: true,
  }));
})();
