const commands = {
  contacts: require('../commands/contacts'),
  deals: require('../commands/deals'),
  activities: require('../commands/activities'),
};

const ENTITIES = Object.keys(commands);

function route({ entity, action, target, flags }) {
  const mod = commands[entity];
  if (!mod) return null;

  const handler = mod[action];
  if (!handler) return undefined;

  return handler({ target, flags });
}

module.exports = { route, ENTITIES };
