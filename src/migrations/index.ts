import * as migration_20261210_204541_initial from './20261210_204541_initial';
import * as migration_20261215_112323_add_localization_tables from './20261215_112323_add_localization_tables';
import * as migration_20261215_120528_add_editorial_roles from './20261215_120528_add_editorial_roles';

export const migrations = [
  {
    up: migration_20261210_204541_initial.up,
    down: migration_20261210_204541_initial.down,
    name: '20261210_204541_initial',
  },
  {
    up: migration_20261215_112323_add_localization_tables.up,
    down: migration_20261215_112323_add_localization_tables.down,
    name: '20261215_112323_add_localization_tables',
  },
  {
    up: migration_20261215_120528_add_editorial_roles.up,
    down: migration_20261215_120528_add_editorial_roles.down,
    name: '20261215_120528_add_editorial_roles'
  },
];
