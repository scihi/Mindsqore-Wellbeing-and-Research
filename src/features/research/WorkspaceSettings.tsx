import React, { useState } from 'react';
import { ResearchWorkspace, WorkspaceMembership, User, WorkspaceInvitation } from '../../types';
import { ArrowLeft, Users, Settings, Plus, X } from 'lucide-react';
import { motion } from 'motion/react';

interface WorkspaceSettingsProps {
  workspaceId: string;
  workspaces: ResearchWorkspace[];
  setWorkspaces: React.Dispatch<React.SetStateAction<ResearchWorkspace[]>>;
  workspaceMemberships: WorkspaceMembership[];
  setWorkspaceMemberships: React.Dispatch<React.SetStateAction<WorkspaceMembership[]>>;
  invitations: WorkspaceInvitation[];
  setInvitations: React.Dispatch<React.SetStateAction<WorkspaceInvitation[]>>;
  users: User[];
  currentUser: User;
  onBack: () => void;
  triggerNotification: (msg: string, type?: 'success'|'error'|'info') => void;
  logEvent: (action: string, type: any, id: string, details: string) => void;
}

export function WorkspaceSettings({
  workspaceId, workspaces, setWorkspaces, workspaceMemberships, setWorkspaceMemberships,
  invitations, setInvitations, users, currentUser, onBack, triggerNotification, logEvent
}: WorkspaceSettingsProps) {
  const [tab, setTab] = useState<'general' | 'members'>('general');
  const workspace = workspaces.find(w => w.id === workspaceId);
  const myRole = workspaceMemberships.find(m => m.workspaceId === workspaceId && m.userId === (currentUser?.id || currentUser?.username))?.role;
  
  const [formData, setFormData] = useState({
    name: workspace?.name || '',
    organization: workspace?.organization || '',
    researchFocus: workspace?.researchFocus || ''
  });

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('researcher');

  if (!workspace) return null;

  const handleSaveGeneral = () => {
    setWorkspaces(prev => prev.map(w => w.id === workspaceId ? { ...w, ...formData, updatedAt: new Date().toISOString() } : w));
    logEvent('UPDATE_WORKSPACE', 'workspace', workspaceId, 'Updated workspace general settings.');
    triggerNotification('Settings saved successfully');
  };

  const handleInvite = () => {
    if (!inviteEmail) return;
    const existing = workspaceMemberships.find(m => m.workspaceId === workspaceId && m.userId === inviteEmail);
    if (existing) {
       triggerNotification('User is already a member', 'error');
       return;
    }
    const newInv: WorkspaceInvitation = {
      id: 'inv-' + Date.now(),
      workspaceId,
      invitedEmail: inviteEmail,
      proposedRole: inviteRole as any,
      invitedBy: currentUser.id || currentUser.username,
      status: 'pending',
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    };
    setInvitations([...invitations, newInv]);
    setInviteEmail('');
    logEvent('CREATE_INVITATION', 'invitation', newInv.id, `Invited ${inviteEmail} as ${inviteRole}.`);
    triggerNotification('Invitation created successfully');
  };

  const handleRemoveMember = (memId: string) => {
    const mem = workspaceMemberships.find(m => m.id === memId);
    if (!mem) return;
    if (mem.role === 'owner') {
      triggerNotification('Cannot remove the workspace owner. Transfer ownership first.', 'error');
      return;
    }
    setWorkspaceMemberships(prev => prev.filter(m => m.id !== memId));
    logEvent('REMOVE_MEMBER', 'membership', memId, `Removed user ${mem.userId} from workspace.`);
    triggerNotification('Member removed');
  };

  const activeMembers = workspaceMemberships.filter(m => m.workspaceId === workspaceId);
  const pendingInvites = invitations.filter(i => i.workspaceId === workspaceId && i.status === 'pending');

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900 mb-6 transition">
        <ArrowLeft className="w-4 h-4" /> Back to Dashboard
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="border-b border-slate-100 p-6 bg-slate-50 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Workspace Settings</h2>
            <p className="text-sm text-slate-500">{workspace.name}</p>
          </div>
          <div className="flex bg-slate-200/50 p-1 rounded-xl">
            <button onClick={() => setTab('general')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${tab === 'general' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>General</button>
            <button onClick={() => setTab('members')} className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition ${tab === 'members' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>Members</button>
          </div>
        </div>

        <div className="p-8">
          {tab === 'general' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6 max-w-xl">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Workspace Name</label>
                <input type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Organization / Institution</label>
                <input type="text" value={formData.organization} onChange={e => setFormData({...formData, organization: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Research Focus</label>
                <textarea value={formData.researchFocus} onChange={e => setFormData({...formData, researchFocus: e.target.value})} rows={3} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-purple-500 outline-none" placeholder="Primary area of study..." />
              </div>
              <button onClick={handleSaveGeneral} disabled={myRole !== 'owner' && myRole !== 'admin'} className="px-6 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 disabled:opacity-50">
                Save Changes
              </button>
            </motion.div>
          )}

          {tab === 'members' && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
              {(myRole === 'owner' || myRole === 'admin') && (
                <div className="bg-purple-50 border border-purple-100 rounded-2xl p-6">
                  <h3 className="font-bold text-purple-900 mb-4">Invite Member</h3>
                  <div className="flex items-center gap-3">
                    <input type="email" placeholder="Email or Username" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} className="flex-1 p-2.5 border border-purple-200 rounded-xl outline-none focus:border-purple-400" />
                    <select value={inviteRole} onChange={e => setInviteRole(e.target.value)} className="p-2.5 border border-purple-200 rounded-xl outline-none focus:border-purple-400 bg-white">
                      <option value="admin">Admin</option>
                      <option value="researcher">Researcher</option>
                      <option value="research_assistant">Research Assistant</option>
                      <option value="data_analyst">Data Analyst</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <button onClick={handleInvite} className="px-5 py-2.5 bg-purple-600 text-white font-bold rounded-xl hover:bg-purple-700">Invite</button>
                  </div>
                </div>
              )}

              <div>
                <h3 className="font-bold text-slate-900 mb-4">Active Members ({activeMembers.length})</h3>
                <div className="space-y-3">
                  {activeMembers.map(m => (
                    <div key={m.id} className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
                      <div>
                        <p className="font-bold text-slate-900">{m.userId}</p>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mt-0.5">{m.role.replace('_', ' ')}</p>
                      </div>
                      {(myRole === 'owner' || myRole === 'admin') && m.userId !== (currentUser.id || currentUser.username) && (
                        <button onClick={() => handleRemoveMember(m.id)} className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition">
                          Remove
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {pendingInvites.length > 0 && (
                <div>
                  <h3 className="font-bold text-slate-900 mb-4">Pending Invitations</h3>
                  <div className="space-y-3">
                    {pendingInvites.map(inv => (
                      <div key={inv.id} className="flex items-center justify-between p-4 border border-slate-200 border-dashed rounded-xl bg-slate-50">
                        <div>
                          <p className="font-bold text-slate-700">{inv.invitedEmail || inv.invitedUserId}</p>
                          <p className="text-xs text-slate-500">Invited as {inv.proposedRole.replace('_', ' ')}</p>
                        </div>
                        <button onClick={() => {
                          setInvitations(prev => prev.filter(i => i.id !== inv.id));
                          logEvent('REVOKE_INVITATION', 'invitation', inv.id, 'Revoked invitation.');
                          triggerNotification('Invitation revoked');
                        }} className="text-sm font-semibold text-rose-500 hover:text-rose-700">Revoke</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
