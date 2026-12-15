<?php

namespace App\Http\Requests;

use App\Models\Outsourcing;
use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateAdministratorUserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $user = $this->route('user');
        $userable = $user instanceof User ? $user->userable : null;

        $rules = [
            'role' => ['required', 'array', 'min:1', 'max:3'],
            'role.*' => ['required', 'string', 'distinct', 'in:evaluator,administrator,operator'],
            'image' => ['sometimes', 'required', 'string', 'max:255'],
        ];

        if ($user instanceof User && $userable instanceof Outsourcing) {
            $rules['nip'] = [
                'sometimes',
                'required',
                'string',
                'max:50',
                Rule::unique('users', 'nip')->ignore($user->getKey()),
                Rule::unique('outsourcings', 'nip')->ignore($userable->getKey()),
            ];
        } else {
            $rules['nip'] = ['prohibited'];
        }

        return $rules;
    }
}
