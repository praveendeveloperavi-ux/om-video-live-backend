// Starter videos (Om Video reels). Files live in backend/uploads/videos. Added to MongoDB on start if missing.
const V = (slug, title, description, deity, file, duration, order) => ({ slug, title, description, deity, video: `${file}.mp4`, thumb: `${file}.jpg`, duration, sortOrder: order });
module.exports = [
  V('ganesha-nimajjanam', 'Ganesha Nimajjanam', 'Lord Ganesha returns to the waters at the end of Vinayaka Chavithi, carrying our prayers with him.', 'ganesha', 'ganesha_reel_1', '1:46', 1),
  V('bala-ganesha-battle', 'Bala Ganesha and the Asura', 'Young Ganesha stands fearless against a mighty demon, the remover of obstacles protecting dharma.', 'ganesha', 'ganesha_reel_2', '1:27', 2),
  V('ganesha-writes-mahabharata', 'Ganesha Writes the Mahabharata', 'Sage Vyasa recites the Mahabharata and Lord Ganesha writes it down without pausing, as the story goes.', 'ganesha', 'ganesha_reel_3', '0:57', 3),
];
