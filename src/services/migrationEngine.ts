import { User, PortalContext, ResearchWorkspace, WorkspaceMembership } from '../types';
import { getLocalStorage, saveLocalStorage } from './database';

export interface MigrationReport {
  usersMigrated: number;
  clientAccessCreated: number;
  adminControlAccessCreated: number;
  orphanedUsers: number;
  duplicateMemberships: number;
  missingOwnershipReferences: number;
  migrationFailures: number;
  details: string[];
}

export function runPortalFoundationMigration(
  users: User[],
  workspaces: ResearchWorkspace[],
  memberships: WorkspaceMembership[]
): {
  migratedUsers: User[];
  report: MigrationReport;
} {
  const report: MigrationReport = {
    usersMigrated: 0,
    clientAccessCreated: 0,
    adminControlAccessCreated: 0,
    orphanedUsers: 0,
    duplicateMemberships: 0,
    missingOwnershipReferences: 0,
    migrationFailures: 0,
    details: []
  };

  const migratedUsers = users.map(user => {
    let migrated = { ...user };
    let hasChanges = false;
    
    if (!migrated.portals) {
      migrated.portals = [];
    }

    // Client migration
    if (!migrated.portals.includes('client')) {
      if (migrated.role !== 'administrator') {
        migrated.portals.push('client');
        report.clientAccessCreated++;
        hasChanges = true;
        report.details.push('Granted client portal access to ' + migrated.username);
      }
    }

    // Admin migration
    if (migrated.role === 'administrator' || migrated.role === 'admin') {
      if (!migrated.portals.includes('control')) {
        migrated.portals.push('control');
        report.adminControlAccessCreated++;
        hasChanges = true;
        report.details.push('Granted control portal access to admin ' + migrated.username);
      }
    }

    // Check orphaned (no portals)
    if (migrated.portals.length === 0) {
      report.orphanedUsers++;
      report.details.push('Warning: User ' + migrated.username + ' has no portal access.');
    }

    if (hasChanges) {
      report.usersMigrated++;
    }

    return migrated;
  });

  return { migratedUsers, report };
}

export interface Milestone2MigrationReport {
  workspacesMigrated: number;
  projectsMigrated: number;
  membershipsMigrated: number;
  details: string[];
}

export function runMilestone2Migration(
  workspaces: any[],
  projects: any[],
  memberships: any[]
): {
  migratedWorkspaces: any[];
  migratedProjects: any[];
  migratedMemberships: any[];
  report: Milestone2MigrationReport;
} {
  const report: Milestone2MigrationReport = {
    workspacesMigrated: 0,
    projectsMigrated: 0,
    membershipsMigrated: 0,
    details: []
  };

  const migratedWorkspaces = workspaces.map(ws => {
    let migrated = { ...ws };
    let hasChanges = false;
    
    if (!migrated.slug) { migrated.slug = ws.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'); hasChanges = true; }
    if (!migrated.ownerId) { 
      // Try to find owner from memberships
      const ownerMem = memberships.find(m => m.workspaceId === ws.id && (m.role === 'owner' || m.role === 'admin'));
      migrated.ownerId = ownerMem ? ownerMem.userId : 'system';
      hasChanges = true;
    }
    if (!migrated.updatedAt) { migrated.updatedAt = migrated.createdAt; hasChanges = true; }
    
    if (hasChanges) {
      report.workspacesMigrated++;
      report.details.push('Migrated workspace: ' + ws.name);
    }
    return migrated;
  });

  const migratedProjects = projects.map(p => {
    let migrated = { ...p };
    let hasChanges = false;

    if (!migrated.ownerId) { migrated.ownerId = p.createdBy; hasChanges = true; }
    if (!migrated.shortDescription) { migrated.shortDescription = p.description || ''; hasChanges = true; }
    if (!migrated.visibility) { migrated.visibility = 'private'; hasChanges = true; }
    if (!migrated.participantAccessMode) { migrated.participantAccessMode = 'invitation_only'; hasChanges = true; }
    if (!migrated.ethicsMetadata) {
      migrated.ethicsMetadata = {
        reviewStatus: 'not_specified',
        isExempt: false,
        requiresInformedConsent: false,
        requiresGuardianConsent: false
      };
      hasChanges = true;
    }
    if (!migrated.dataGovernance) {
      migrated.dataGovernance = {
        sensitivityLevel: 'standard',
        allowAccountLinkageRequest: false,
        collectDeviceMetadata: false,
        allowDirectIdentifierExport: false
      };
      hasChanges = true;
    }
    if (!migrated.updatedAt) { migrated.updatedAt = migrated.createdAt; hasChanges = true; }

    if (hasChanges) {
      report.projectsMigrated++;
      report.details.push('Migrated project: ' + p.name);
    }
    return migrated;
  });

  const migratedMemberships = memberships.map(m => {
    let migrated = { ...m };
    let hasChanges = false;
    if (!migrated.id) { migrated.id = 'mem-' + Math.random().toString(36).substr(2, 9); hasChanges = true; }
    if (hasChanges) {
      report.membershipsMigrated++;
    }
    return migrated;
  });

  return { migratedWorkspaces, migratedProjects, migratedMemberships, report };
}
