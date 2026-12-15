import * as migration_20261210_204541_initial from './20261210_204541_initial';
import * as migration_20261215_112323_add_localization_tables from './20261215_112323_add_localization_tables';
import * as migration_20261215_120528_add_editorial_roles from './20261215_120528_add_editorial_roles';
import * as migration_20261215_130830_add_newsletter_subscribers_and_invitations from './20261215_130830_add_newsletter_subscribers_and_invitations';
import * as migration_20261215_135636_add_newsroom_video_sources_and_rag from './20261215_135636_add_newsroom_video_sources_and_rag';
import * as migration_20261215_144000_add_post_view_analytics from './20261215_144000_add_post_view_analytics';
import * as migration_20261215_164000_add_community_and_push from './20261215_164000_add_community_and_push';
import * as migration_20261215_180000_add_team_collaboration from './20261215_180000_add_team_collaboration';
import * as migration_20261215_181500_add_team_chat from './20261215_181500_add_team_chat';
import * as migration_20261215_190000_add_community_moderation from './20261215_190000_add_community_moderation';

export const migrations = [
  { up: migration_20261210_204541_initial.up, down: migration_20261210_204541_initial.down, name: '20261210_204541_initial' },
  { up: migration_20261215_112323_add_localization_tables.up, down: migration_20261215_112323_add_localization_tables.down, name: '20261215_112323_add_localization_tables' },
  { up: migration_20261215_120528_add_editorial_roles.up, down: migration_20261215_120528_add_editorial_roles.down, name: '20261215_120528_add_editorial_roles' },
  { up: migration_20261215_130830_add_newsletter_subscribers_and_invitations.up, down: migration_20261215_130830_add_newsletter_subscribers_and_invitations.down, name: '20261215_130830_add_newsletter_subscribers_and_invitations' },
  { up: migration_20261215_135636_add_newsroom_video_sources_and_rag.up, down: migration_20261215_135636_add_newsroom_video_sources_and_rag.down, name: '20261215_135636_add_newsroom_video_sources_and_rag' },
  { up: migration_20261215_144000_add_post_view_analytics.up, down: migration_20261215_144000_add_post_view_analytics.down, name: '20261215_144000_add_post_view_analytics' },
  { up: migration_20261215_164000_add_community_and_push.up, down: migration_20261215_164000_add_community_and_push.down, name: '20261215_164000_add_community_and_push' },
  { up: migration_20261215_180000_add_team_collaboration.up, down: migration_20261215_180000_add_team_collaboration.down, name: '20261215_180000_add_team_collaboration' },
  { up: migration_20261215_181500_add_team_chat.up, down: migration_20261215_181500_add_team_chat.down, name: '20261215_181500_add_team_chat' },
  { up: migration_20261215_190000_add_community_moderation.up, down: migration_20261215_190000_add_community_moderation.down, name: '20261215_190000_add_community_moderation' },
];
