import React from "react";
import {
  User,
  Users,
  Building,
  CreditCard,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  HelpCircle,
  Landmark,
} from "lucide-react";
import { TaxpayerInfo, FilingStatus, Dependent } from "../types/tax";

interface TaxpayerFormProps {
  taxpayer: TaxpayerInfo;
  onChange: (updated: TaxpayerInfo) => void;
  onNextStep: () => void;
}

export const TaxpayerForm: React.FC<TaxpayerFormProps> = ({
  taxpayer,
  onChange,
  onNextStep,
}) => {
  const updateField = <K extends keyof TaxpayerInfo>(field: K, value: TaxpayerInfo[K]) => {
    onChange({ ...taxpayer, [field]: value });
  };

  const handleAddDependent = () => {
    const newDep: Dependent = {
      id: `dep-${Date.now()}`,
      firstName: "",
      lastName: taxpayer.lastName || "",
      ssn: "",
      relationship: "Child",
      dob: "2018-01-01",
      isChildTaxCredit: true,
      isOtherDependentCredit: false,
      monthsLivedWithTaxpayer: 12,
    };
    onChange({
      ...taxpayer,
      dependents: [...taxpayer.dependents, newDep],
    });
  };

  const handleUpdateDependent = (
    id: string,
    field: keyof Dependent,
    value: any
  ) => {
    const updated = taxpayer.dependents.map((dep) => {
      if (dep.id === id) {
        if (field === "isChildTaxCredit" && value === true) {
          return { ...dep, isChildTaxCredit: true, isOtherDependentCredit: false };
        }
        if (field === "isOtherDependentCredit" && value === true) {
          return { ...dep, isChildTaxCredit: false, isOtherDependentCredit: true };
        }
        return { ...dep, [field]: value };
      }
      return dep;
    });
    onChange({ ...taxpayer, dependents: updated });
  };

  const handleRemoveDependent = (id: string) => {
    onChange({
      ...taxpayer,
      dependents: taxpayer.dependents.filter((d) => d.id !== id),
    });
  };

  const filingStatusOptions: {
    value: FilingStatus;
    label: string;
    description: string;
    stdDeduction: string;
  }[] = [
    {
      value: "single",
      label: "Single",
      description: "Unmarried, divorced, or legally separated on Dec 31",
      stdDeduction: "$14,600",
    },
    {
      value: "married_joint",
      label: "Married Filing Jointly",
      description: "Married couples combining total income and deductions",
      stdDeduction: "$29,200",
    },
    {
      value: "head_of_household",
      label: "Head of Household",
      description: "Unmarried, paid >50% of home costs for a qualifying dependent",
      stdDeduction: "$21,900",
    },
    {
      value: "married_separate",
      label: "Married Filing Separately",
      description: "Married spouses choosing to file individual tax returns",
      stdDeduction: "$14,600",
    },
    {
      value: "qualifying_surviving_spouse",
      label: "Qualifying Surviving Spouse",
      description: "Spouse passed away within the last 2 tax years with dependent child",
      stdDeduction: "$29,200",
    },
  ];

  return (
    <div className="space-y-8 max-w-5xl mx-auto py-4">
      {/* Step Header */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-3 bg-slate-900 text-emerald-400 rounded-xl shadow-xs">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Taxpayer Demographics & Filing Status
            </h2>
            <p className="text-sm text-slate-500">
              Enter official legal name, Social Security Number, residential address, and dependent qualifications for Form 1040.
            </p>
          </div>
        </div>
      </div>

      {/* 1. Filing Status Selector */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <span>1. Select Filing Status</span>
          <span className="text-xs font-normal text-slate-500">
            (Determines your 2024 standard deduction and tax brackets)
          </span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {filingStatusOptions.map((opt) => {
            const isSelected = taxpayer.filingStatus === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                id={`filing-status-${opt.value}`}
                onClick={() => updateField("filingStatus", opt.value)}
                className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                  isSelected
                    ? "bg-emerald-50/50 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs"
                    : "bg-slate-50/50 border-slate-200 hover:bg-slate-50 hover:border-slate-300"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`font-bold text-sm ${
                        isSelected ? "text-emerald-950" : "text-slate-800"
                      }`}
                    >
                      {opt.label}
                    </span>
                    {isSelected && (
                      <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center">
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed mb-3">
                    {opt.description}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-400 font-medium">Std Deduction:</span>
                  <span className="font-bold text-slate-700 font-mono">
                    {opt.stdDeduction}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Primary Taxpayer Personal Information */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900">
          2. Primary Taxpayer Information
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              First Name & Middle Initial *
            </label>
            <input
              id="taxpayer-first-name"
              type="text"
              value={taxpayer.firstName}
              onChange={(e) => updateField("firstName", e.target.value)}
              placeholder="e.g. Marcus A."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Last Name *
            </label>
            <input
              id="taxpayer-last-name"
              type="text"
              value={taxpayer.lastName}
              onChange={(e) => updateField("lastName", e.target.value)}
              placeholder="e.g. Vance"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Social Security Number (SSN / ITIN) *
            </label>
            <input
              id="taxpayer-ssn"
              type="text"
              value={taxpayer.ssn}
              onChange={(e) => updateField("ssn", e.target.value)}
              placeholder="XXX-XX-XXXX"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Date of Birth
            </label>
            <input
              id="taxpayer-dob"
              type="date"
              value={taxpayer.dob}
              onChange={(e) => updateField("dob", e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Occupation (Form 1040 signature line)
            </label>
            <input
              id="taxpayer-occupation"
              type="text"
              value={taxpayer.occupation}
              onChange={(e) => updateField("occupation", e.target.value)}
              placeholder="e.g. Software Consultant"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Phone Number
            </label>
            <input
              id="taxpayer-phone"
              type="tel"
              value={taxpayer.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              placeholder="(555) 000-0000"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>
        </div>

        {/* Address */}
        <div className="pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Street Address
            </label>
            <input
              id="taxpayer-street"
              type="text"
              value={taxpayer.streetAddress}
              onChange={(e) => updateField("streetAddress", e.target.value)}
              placeholder="123 Main St"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Apt / Suite / Unit
            </label>
            <input
              id="taxpayer-apt"
              type="text"
              value={taxpayer.aptNumber}
              onChange={(e) => updateField("aptNumber", e.target.value)}
              placeholder="Apt 4B"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              City
            </label>
            <input
              id="taxpayer-city"
              type="text"
              value={taxpayer.city}
              onChange={(e) => updateField("city", e.target.value)}
              placeholder="San Francisco"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              State
            </label>
            <input
              id="taxpayer-state"
              type="text"
              maxLength={2}
              value={taxpayer.state}
              onChange={(e) => updateField("state", e.target.value.toUpperCase())}
              placeholder="CA"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white uppercase font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              ZIP Code
            </label>
            <input
              id="taxpayer-zip"
              type="text"
              value={taxpayer.zipCode}
              onChange={(e) => updateField("zipCode", e.target.value)}
              placeholder="94111"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-mono"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address (for e-filing & notifications)
            </label>
            <input
              id="taxpayer-email"
              type="email"
              value={taxpayer.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder="taxpayer@example.com"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>
        </div>

        {/* Special Standard Deduction Flags */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-6 text-sm text-slate-700">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={taxpayer.isOver65}
              onChange={(e) => updateField("isOver65", e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
            />
            <span>Born before Jan 2, 1960 (Age 65 or older)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={taxpayer.isBlind}
              onChange={(e) => updateField("isBlind", e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
            />
            <span>Legally Blind (Extra $1,950 Standard Deduction)</span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={taxpayer.canBeClaimedAsDependent}
              onChange={(e) => updateField("canBeClaimedAsDependent", e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
            />
            <span>Can be claimed as a dependent on someone else's return</span>
          </label>
        </div>
      </div>

      {/* 3. Spouse Information (if Married) */}
      {(taxpayer.filingStatus === "married_joint" ||
        taxpayer.filingStatus === "married_separate") && (
        <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-indigo-600" />
              <span>3. Spouse Information</span>
            </h3>
            <span className="text-xs text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded font-medium">
              Required for {taxpayer.filingStatus === "married_joint" ? "MFJ" : "MFS"}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spouse First Name *
              </label>
              <input
                id="spouse-first-name"
                type="text"
                value={taxpayer.spouseFirstName}
                onChange={(e) => updateField("spouseFirstName", e.target.value)}
                placeholder="Elena"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spouse Last Name *
              </label>
              <input
                id="spouse-last-name"
                type="text"
                value={taxpayer.spouseLastName}
                onChange={(e) => updateField("spouseLastName", e.target.value)}
                placeholder="Vance"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spouse SSN / ITIN *
              </label>
              <input
                id="spouse-ssn"
                type="text"
                value={taxpayer.spouseSsn}
                onChange={(e) => updateField("spouseSsn", e.target.value)}
                placeholder="XXX-XX-XXXX"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spouse Date of Birth
              </label>
              <input
                id="spouse-dob"
                type="date"
                value={taxpayer.spouseDob}
                onChange={(e) => updateField("spouseDob", e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Spouse Occupation
              </label>
              <input
                id="spouse-occupation"
                type="text"
                value={taxpayer.spouseOccupation}
                onChange={(e) => updateField("spouseOccupation", e.target.value)}
                placeholder="UX Research Lead"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-6 text-sm text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={taxpayer.spouseIsOver65}
                onChange={(e) => updateField("spouseIsOver65", e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              <span>Spouse born before Jan 2, 1960</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={taxpayer.spouseIsBlind}
                onChange={(e) => updateField("spouseIsBlind", e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
              />
              <span>Spouse is Legally Blind</span>
            </label>
          </div>
        </div>
      )}

      {/* 4. Dependents Section */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              <span>4. Dependents & Child Tax Credit</span>
            </h3>
            <p className="text-xs text-slate-500">
              Qualifying children under 17 receive up to <strong>$2,000 Child Tax Credit</strong>. Other qualifying dependents receive <strong>$500 credit</strong>.
            </p>
          </div>

          <button
            type="button"
            id="add-dependent-btn"
            onClick={handleAddDependent}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Dependent
          </button>
        </div>

        {taxpayer.dependents.length === 0 ? (
          <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/50">
            <p className="text-sm text-slate-500 mb-2">
              No dependents claimed yet.
            </p>
            <button
              type="button"
              onClick={handleAddDependent}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
            >
              + Add a child or dependent
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 font-semibold border-b border-slate-200">
                  <th className="py-2.5 px-3">First Name</th>
                  <th className="py-2.5 px-3">Last Name</th>
                  <th className="py-2.5 px-3">SSN</th>
                  <th className="py-2.5 px-3">Relationship</th>
                  <th className="py-2.5 px-3">Date of Birth</th>
                  <th className="py-2.5 px-3 text-center">Child Tax Credit ($2k)</th>
                  <th className="py-2.5 px-3 text-center">Other Dependent ($500)</th>
                  <th className="py-2.5 px-3 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {taxpayer.dependents.map((dep) => (
                  <tr key={dep.id} className="hover:bg-slate-50">
                    <td className="p-2">
                      <input
                        type="text"
                        value={dep.firstName}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "firstName", e.target.value)
                        }
                        placeholder="Child First"
                        className="w-full px-2 py-1 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={dep.lastName}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "lastName", e.target.value)
                        }
                        placeholder="Last Name"
                        className="w-full px-2 py-1 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-xs"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="text"
                        value={dep.ssn}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "ssn", e.target.value)
                        }
                        placeholder="XXX-XX-XXXX"
                        className="w-28 px-2 py-1 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-xs font-mono"
                      />
                    </td>
                    <td className="p-2">
                      <select
                        value={dep.relationship}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "relationship", e.target.value)
                        }
                        className="px-2 py-1 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-xs bg-white"
                      >
                        <option value="Son">Son</option>
                        <option value="Daughter">Daughter</option>
                        <option value="Stepson">Stepson</option>
                        <option value="Stepdaughter">Stepdaughter</option>
                        <option value="Grandchild">Grandchild</option>
                        <option value="Foster Child">Foster Child</option>
                        <option value="Parent">Parent</option>
                        <option value="Other Relative">Other Relative</option>
                      </select>
                    </td>
                    <td className="p-2">
                      <input
                        type="date"
                        value={dep.dob}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "dob", e.target.value)
                        }
                        className="px-2 py-1 border border-slate-300 rounded focus:ring-1 focus:ring-blue-500 text-xs"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={dep.isChildTaxCredit}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "isChildTaxCredit", e.target.checked)
                        }
                        className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-slate-300"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <input
                        type="checkbox"
                        checked={dep.isOtherDependentCredit}
                        onChange={(e) =>
                          handleUpdateDependent(dep.id, "isOtherDependentCredit", e.target.checked)
                        }
                        className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                      />
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveDependent(dep.id)}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 rounded"
                        title="Delete dependent"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 5. Direct Deposit / Refund Banking Information */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-xs space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Landmark className="w-5 h-5 text-emerald-600" />
          <span>5. Electronic Direct Deposit (Form 1040 Line 35b-d)</span>
        </h3>
        <p className="text-xs text-slate-500">
          Fastest way to receive IRS refunds directly into your bank account.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Routing Transit Number (9 digits)
            </label>
            <input
              id="bank-routing"
              type="text"
              maxLength={9}
              value={taxpayer.bankRoutingNumber}
              onChange={(e) => updateField("bankRoutingNumber", e.target.value)}
              placeholder="121000358"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Number
            </label>
            <input
              id="bank-account"
              type="text"
              value={taxpayer.bankAccountNumber}
              onChange={(e) => updateField("bankAccountNumber", e.target.value)}
              placeholder="984210459921"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Account Type
            </label>
            <select
              id="bank-type"
              value={taxpayer.bankAccountType}
              onChange={(e) =>
                updateField("bankAccountType", e.target.value as "checking" | "savings")
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="checking">Checking</option>
              <option value="savings">Savings</option>
            </select>
          </div>
        </div>
      </div>

      {/* Navigation Continue */}
      <div className="flex justify-end pt-4">
        <button
          type="button"
          onClick={onNextStep}
          className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium rounded-lg text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-2"
        >
          <span>Continue to Schedule C Business</span>
          <span>→</span>
        </button>
      </div>
    </div>
  );
};
