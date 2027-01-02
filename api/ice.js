// Optional own TURN relay for strict networks. Set TURN_URL, TURN_USERNAME, TURN_CREDENTIAL in Vercel.
// These reach every player's browser, so use credentials made for this game only.
module.exports = (req, res) => {
  const { TURN_URL, TURN_USERNAME, TURN_CREDENTIAL } = process.env;
  res.setHeader('cache-control', 'no-store');
  res.status(200).json(TURN_URL ? [{ urls: TURN_URL.split(','), username: TURN_USERNAME, credential: TURN_CREDENTIAL }] : []);
};
